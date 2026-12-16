import { TestBed } from '@angular/core/testing';

import { SUPABASE_CLIENT } from '../supabase.client';
import { OutfitService, type Outfit, type OutfitWithStatus } from '../services/outfit.service';
import { describe, expect, it, vi } from 'vitest';

type Result = { data: unknown; error: unknown };

function outfit(changes: Partial<Outfit> = {}): Outfit {
  return {
    id: 'o-1',
    user_id: 'user-1',
    name: null,
    favorite: false,
    notes: null,
    season: 'summer',
    created_at: '2026-11-27T00:00:00Z',
    ...changes,
  };
}

// Query-Builder-Mock: jede Kette ist awaitbar und liefert das nächste Ergebnis aus der Queue.
function createQuery(results: Result[]) {
  const calls: { method: string; args: unknown[] }[] = [];
  const next = () => Promise.resolve(results.shift() ?? { data: null, error: null });
  const builder: Record<string, unknown> = {};
  for (const method of ['select', 'update', 'eq', 'order', 'in', 'ilike']) {
    builder[method] = (...args: unknown[]) => {
      calls.push({ method, args });
      return builder;
    };
  }
  builder['single'] = (...args: unknown[]) => {
    calls.push({ method: 'single', args });
    return next();
  };
  builder['then'] = (resolve: (value: Result) => unknown, reject: (reason: unknown) => unknown) =>
    next().then(resolve, reject);
  return { builder, calls };
}

function setup(results: Result[] = []) {
  const query = createQuery(results);
  const client = { from: vi.fn(() => query.builder) };

  TestBed.configureTestingModule({ providers: [{ provide: SUPABASE_CLIENT, useValue: client }] });
  return { service: TestBed.inject(OutfitService), client, calls: query.calls };
}

describe('OutfitService', () => {
  describe('getAll', () => {
    it('sortiert Favoriten zuerst, danach neueste zuerst, und liefert is_complete mit', async () => {
      const outfits: OutfitWithStatus[] = [
        { ...outfit({ id: 'o-2', favorite: true }), is_complete: true },
        { ...outfit(), is_complete: false },
      ];
      const { service, client, calls } = setup([{ data: outfits, error: null }]);

      await expect(service.getAll()).resolves.toEqual(outfits);

      expect(client.from).toHaveBeenCalledWith('outfits');
      expect(calls.find((c) => c.method === 'select')?.args).toEqual([
      '*, is_complete, outfit_items(layer, garment:garments(id, image_path))',
      ]);
      expect(calls.filter((c) => c.method === 'order').map((c) => c.args)).toEqual([
        ['favorite', { ascending: false }],
        ['created_at', { ascending: false }],
      ]);
    });

    it('wirft bei Fehler', async () => {
      const error = new Error('db');
      const { service } = setup([{ data: null, error }]);

      await expect(service.getAll()).rejects.toBe(error);
    });
  });

  describe('getAll mit Filter', () => {
    const FILTER_METHODS = ['in', 'eq', 'ilike'];

    it('bildet jeden Filter auf den passenden PostgREST-Filter ab', async () => {
      const { service, calls } = setup([{ data: [], error: null }]);

      await service.getAll({ seasons: ['summer', 'spring'], status: 'incomplete', favorite: true, search: 'Büro' });

      expect(calls.filter((c) => FILTER_METHODS.includes(c.method))).toEqual([
        { method: 'in', args: ['season', ['summer', 'spring']] },
        { method: 'eq', args: ['is_complete', false] },
        { method: 'eq', args: ['favorite', true] },
        { method: 'ilike', args: ['name', '%Büro%'] },
      ]);
    });

    it('status complete filtert auf is_complete true', async () => {
      const { service, calls } = setup([{ data: [], error: null }]);

      await service.getAll({ status: 'complete' });

      expect(calls.filter((c) => FILTER_METHODS.includes(c.method))).toEqual([
        { method: 'eq', args: ['is_complete', true] },
      ]);
    });

    it('ignoriert leere Arrays, fehlenden Status, favorite: false und leeren Suchtext', async () => {
      const { service, calls } = setup([{ data: [], error: null }]);

      await service.getAll({ seasons: [], favorite: false, search: '' });

      expect(calls.filter((c) => FILTER_METHODS.includes(c.method))).toEqual([]);
    });
  });

  describe('setFavorite', () => {
    it('setzt favorite für das Outfit und gibt den Datensatz zurück', async () => {
      const updated = outfit({ favorite: true });
      const { service, calls } = setup([{ data: updated, error: null }]);

      await expect(service.setFavorite('o-1', true)).resolves.toEqual(updated);

      expect(calls).toContainEqual({ method: 'update', args: [{ favorite: true }] });
      expect(calls).toContainEqual({ method: 'eq', args: ['id', 'o-1'] });
    });

    it('wirft den Supabase-Fehler', async () => {
      const error = { message: 'boom' };
      const { service } = setup([{ data: null, error }]);

      await expect(service.setFavorite('o-1', false)).rejects.toBe(error);
    });
  });
});
