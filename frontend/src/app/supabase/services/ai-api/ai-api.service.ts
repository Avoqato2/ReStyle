import { Injectable, inject } from '@angular/core';
import { FunctionsHttpError, FunctionsRelayError } from '@supabase/supabase-js';

import { SUPABASE_CLIENT } from '../../supabase.client';
import type { Enums } from '../../supabase.types';
import type { GarmentFilter } from '../garment.service';

type Layer = Enums<'garment_layer'>;
type Season = Enums<'garment_season'>;

// Filter für einen Layer, wie ihn die Edge Function liefert. Passt direkt in GarmentService.getAll.
export type IdeaLayerFilter = Required<Pick<GarmentFilter, 'layers' | 'categories' | 'colors' | 'seasons'>>;

// Ein Filter pro Layer, null = Layer nicht Teil der Idee.
export type IdeaFilters = Record<Layer, IdeaLayerFilter | null>;

// Anfrage ohne Verlauf (auch Form der Einträge im Verlauf).
export type IdeaRequestBase = {
  occasions: string[]; // max. 10, je ≤ 30 Zeichen
  seasons: Season[]; // max. 5
  styles: string[]; // max. 10, je ≤ 30 Zeichen
  prompt?: string; // ≤ 500 Zeichen
};

export type IdeaHistoryEntry = { request: IdeaRequestBase; filters: IdeaFilters };

// Anfrage an outfit-api. history: frühere Anfragen dieser Sitzung, älteste zuerst, max. 3.
export type IdeaRequest = IdeaRequestBase & { history?: IdeaHistoryEntry[] };

export type OutfitIdeaErrorCode =
  | 'invalid_input'
  | 'unauthorized'
  | 'incomplete_wardrobe'
  | 'rate_limited'
  | 'timeout'
  | 'ai_failed'
  | 'internal_error'
  | 'network';

const KNOWN_CODES: readonly OutfitIdeaErrorCode[] = [
  'invalid_input',
  'unauthorized',
  'incomplete_wardrobe',
  'rate_limited',
  'timeout',
  'ai_failed',
  'internal_error',
];

export const MAX_HISTORY = 3;

// Fehler der Ideen-Anfrage. Bei incomplete_wardrobe: missing = fehlende Layer,
// seasons nur gesetzt, wenn erst die gewählten Saisons das Outfit unmöglich machen.
export class OutfitIdeaError extends Error {
  constructor(
    readonly code: OutfitIdeaErrorCode,
    readonly missing: Layer[] = [],
    readonly seasons?: Season[],
  ) {
    super(`outfit-api: ${code}`);
    this.name = 'OutfitIdeaError';
  }
}

// Hängt eine Antwort an den Verlauf an und behält nur die letzten MAX_HISTORY Einträge.
export function appendHistory(
  history: readonly IdeaHistoryEntry[],
  request: IdeaRequest,
  filters: IdeaFilters,
): IdeaHistoryEntry[] {
  // Einträge haben keinen eigenen Verlauf, sonst würde er immer tiefer verschachtelt.
  const base: IdeaRequest = { ...request };
  delete base.history;
  return [...history, { request: base, filters }].slice(-MAX_HISTORY);
}

@Injectable({
  providedIn: 'root',
})
export class AiApiService {
  private readonly supabase = inject(SUPABASE_CLIENT);

  // Fragt die KI nach einer Outfit-Idee und liefert pro Layer einen Filter für den Swiper (SCRUM-194).
  async getOutfitIdea(request: IdeaRequest): Promise<IdeaFilters> {
    const { data, error, response } = await this.supabase.functions.invoke<{ filters: IdeaFilters }>('outfit-api', {
      body: request,
    });

    if (error) {
      throw await toIdeaError(error, response);
    }
    if (!data?.filters) {
      throw new OutfitIdeaError('internal_error');
    }
    return data.filters;
  }
}

// Fehler von functions.invoke → OutfitIdeaError. Antworten der Function haben { error, missing?, seasons? }.
async function toIdeaError(error: unknown, response: Response | undefined): Promise<OutfitIdeaError> {
  const fromFunction = error instanceof FunctionsHttpError || error instanceof FunctionsRelayError;
  if (!fromFunction || !response) {
    return new OutfitIdeaError('network');
  }
  // 401 kommt von withSupabase (Login), nicht aus dem Code der Function, und hat ein anderes Format.
  if (response.status === 401) {
    return new OutfitIdeaError('unauthorized');
  }

  const body = (await response.json().catch(() => null)) as {
    error?: unknown;
    missing?: Layer[];
    seasons?: Season[];
  } | null;
  const code = KNOWN_CODES.find((known) => known === body?.error) ?? 'internal_error';
  return new OutfitIdeaError(code, body?.missing ?? [], body?.seasons);
}
