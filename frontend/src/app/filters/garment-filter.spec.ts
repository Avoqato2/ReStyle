import { describe, expect, it } from 'vitest';

import { toGarmentFilter } from './garment-filter';

describe('toGarmentFilter', () => {
  it('returns empty filter for empty selection', () => {
    expect(toGarmentFilter({})).toEqual({});
  });

  it('maps categories, colors and seasons', () => {
    expect(toGarmentFilter({ categories: ['jeans'], colors: ['blue', 'black'], seasons: ['winter'] })).toEqual({
      categories: ['jeans'],
      colors: ['blue', 'black'],
      seasons: ['winter'],
    });
  });

  it('maps favorite chip to favorite: true only', () => {
    expect(toGarmentFilter({ favorite: ['favorite'] })).toEqual({ favorite: true });
  });

  it('omits empty arrays and status', () => {
    expect(toGarmentFilter({ categories: [], colors: [], status: ['complete'] })).toEqual({});
  });
});
