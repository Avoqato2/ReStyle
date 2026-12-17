import { TestBed } from '@angular/core/testing';
import { FunctionsFetchError, FunctionsHttpError, FunctionsRelayError } from '@supabase/supabase-js';

import { SUPABASE_CLIENT } from '../supabase.client';
import {
  AiApiService,
  MAX_HISTORY,
  OutfitIdeaError,
  appendHistory,
  type IdeaFilters,
  type IdeaHistoryEntry,
  type IdeaRequest,
} from '../services/ai-api/ai-api.service';

type InvokeResult = { data: unknown; error: unknown; response?: Response };

const filters: IdeaFilters = {
  outer: null,
  top: { layers: ['top'], categories: ['shirt'], colors: ['white'], seasons: ['winter'] },
  bottom: { layers: ['bottom'], categories: ['jeans'], colors: ['blue'], seasons: ['winter'] },
  full_body: null,
  shoes: { layers: ['shoes'], categories: ['boots'], colors: ['black', 'brown'], seasons: ['winter'] },
};

const request: IdeaRequest = { occasions: ['Arbeit'], seasons: ['winter'], styles: ['Klassisch'], prompt: 'Konferenz' };

function setup(result: InvokeResult) {
  const invoke = vi.fn(async () => result);
  TestBed.configureTestingModule({ providers: [{ provide: SUPABASE_CLIENT, useValue: { functions: { invoke } } }] });
  return { service: TestBed.inject(AiApiService), invoke };
}

// Antwort der Function mit Status != 2xx, so wie functions.invoke sie liefert.
function httpError(status: number, body: unknown): InvokeResult {
  const response = new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  return { data: null, error: new FunctionsHttpError(response), response };
}

async function caught(promise: Promise<unknown>): Promise<OutfitIdeaError> {
  const error = await promise.then(
    () => undefined,
    (reason: unknown) => reason,
  );
  expect(error).toBeInstanceOf(OutfitIdeaError);
  return error as OutfitIdeaError;
}

describe('AiApiService', () => {
  describe('getOutfitIdea', () => {
    it('ruft outfit-api mit der Anfrage als Body auf und liefert die Filter', async () => {
      const { service, invoke } = setup({ data: { filters }, error: null });

      await expect(service.getOutfitIdea(request)).resolves.toEqual(filters);

      expect(invoke).toHaveBeenCalledTimes(1);
      expect(invoke).toHaveBeenCalledWith('outfit-api', { body: request });
    });

    it('schickt den Verlauf unverändert mit', async () => {
      const history: IdeaHistoryEntry[] = [{ request, filters }];
      const { service, invoke } = setup({ data: { filters }, error: null });

      await service.getOutfitIdea({ ...request, prompt: 'Bitte wärmer', history });

      expect(invoke).toHaveBeenCalledWith('outfit-api', { body: { ...request, prompt: 'Bitte wärmer', history } });
    });

    it('unvollständige Garderobe: liefert fehlende Layer, ohne Saisons', async () => {
      const { service } = setup(httpError(422, { error: 'incomplete_wardrobe', missing: ['shoes'] }));

      const error = await caught(service.getOutfitIdea(request));

      expect(error.code).toBe('incomplete_wardrobe');
      expect(error.missing).toEqual(['shoes']);
      expect(error.seasons).toBeUndefined();
    });

    it('unvollständig erst durch die Saisonwahl: liefert fehlende Layer und Saisons', async () => {
      const { service } = setup(
        httpError(422, { error: 'incomplete_wardrobe', missing: ['top', 'bottom'], seasons: ['winter'] }),
      );

      const error = await caught(service.getOutfitIdea(request));

      expect(error.code).toBe('incomplete_wardrobe');
      expect(error.missing).toEqual(['top', 'bottom']);
      expect(error.seasons).toEqual(['winter']);
    });

    it.each([
      [400, 'invalid_input'],
      [429, 'rate_limited'],
      [504, 'timeout'],
      [502, 'ai_failed'],
      [500, 'internal_error'],
    ] as const)('Status %i mit Code %s wird zu diesem Code', async (status, code) => {
      const { service } = setup(httpError(status, { error: code }));

      const error = await caught(service.getOutfitIdea(request));

      expect(error.code).toBe(code);
      expect(error.missing).toEqual([]);
    });

    it('401 von der Login-Prüfung wird zu unauthorized, egal welcher Body', async () => {
      const { service } = setup(httpError(401, { source: 'supabase', code: 'InvalidCredentials', message: 'x' }));

      const error = await caught(service.getOutfitIdea(request));

      expect(error.code).toBe('unauthorized');
    });

    it('unbekannter Fehlercode wird zu internal_error', async () => {
      const { service } = setup(httpError(500, { error: 'something_new' }));

      expect((await caught(service.getOutfitIdea(request))).code).toBe('internal_error');
    });

    it('Fehlerantwort ohne JSON wird zu internal_error', async () => {
      const response = new Response('Bad Gateway', { status: 502 });
      const { service } = setup({ data: null, error: new FunctionsRelayError(response), response });

      expect((await caught(service.getOutfitIdea(request))).code).toBe('internal_error');
    });

    it('keine Verbindung wird zu network', async () => {
      const { service } = setup({ data: null, error: new FunctionsFetchError(new TypeError('Failed to fetch')) });

      expect((await caught(service.getOutfitIdea(request))).code).toBe('network');
    });

    it('Erfolg ohne Filter in der Antwort wird zu internal_error', async () => {
      const { service } = setup({ data: {}, error: null });

      expect((await caught(service.getOutfitIdea(request))).code).toBe('internal_error');
    });
  });
});

describe('appendHistory', () => {
  it('hängt Anfrage (ohne eigenen Verlauf) und Filter an', () => {
    const nested: IdeaRequest = { ...request, history: [{ request, filters }] };

    const history = appendHistory([], nested, filters);

    expect(history).toEqual([{ request, filters }]);
    expect('history' in history[0].request).toBe(false);
  });

  it(`behält nur die letzten ${MAX_HISTORY} Einträge, älteste zuerst`, () => {
    const entries = ['a', 'b', 'c'].map((prompt) => ({ request: { ...request, prompt }, filters }));

    const history = appendHistory(entries, { ...request, prompt: 'd' }, filters);

    expect(history.map((entry) => entry.request.prompt)).toEqual(['b', 'c', 'd']);
  });

  it('verändert den bisherigen Verlauf nicht', () => {
    const before: IdeaHistoryEntry[] = [{ request, filters }];

    appendHistory(before, request, filters);

    expect(before).toHaveLength(1);
  });
});
