import { assert, assertEquals } from 'jsr:@std/assert@^1';

import { outfit_request } from '../../outfit-api/types_index.ts';

const minimal = { occasions: [], seasons: [], styles: [] };

const filters = {
    outer: null, top: null, bottom: null, full_body: null,
    shoes: { layers: ['shoes'], categories: ['boots'], colors: ['black'], seasons: ['winter'] },
};
const entry = { request: { occasions: ['Arbeit'], seasons: ['winter'], styles: [] }, filters };

function accepts(body: unknown) {
    return outfit_request.safeParse(body).success;
}

Deno.test('outfit_request: Minimal-Anfrage ist gültig, Verlauf wird []', () => {
    const parsed = outfit_request.parse(minimal);
    assertEquals(parsed.history, []);
    assertEquals(parsed.prompt, undefined);
});

Deno.test('outfit_request: Pflichtfelder fehlen = ungültig', () => {
    assert(!accepts({}));
    assert(!accepts(null));
    assert(!accepts({ seasons: [], styles: [] }));
});

Deno.test('outfit_request: Chips werden getrimmt', () => {
    const parsed = outfit_request.parse({ ...minimal, occasions: ['  Arbeit  '] });
    assertEquals(parsed.occasions, ['Arbeit']);
});

Deno.test('outfit_request: leere Chips sind ungültig, auch nur Leerzeichen', () => {
    assert(!accepts({ ...minimal, styles: [''] }));
    assert(!accepts({ ...minimal, styles: ['   '] }));
});

Deno.test('outfit_request: Chip max. 30 Zeichen', () => {
    assert(accepts({ ...minimal, occasions: ['a'.repeat(30)] }));
    assert(!accepts({ ...minimal, occasions: ['a'.repeat(31)] }));
});

Deno.test('outfit_request: max. 10 Chips pro Liste', () => {
    assert(accepts({ ...minimal, occasions: Array(10).fill('x') }));
    assert(!accepts({ ...minimal, occasions: Array(11).fill('x') }));
    assert(!accepts({ ...minimal, styles: Array(11).fill('x') }));
});

Deno.test('outfit_request: nur bekannte Saisons', () => {
    assert(accepts({ ...minimal, seasons: ['winter', 'transitional_season'] }));
    assert(!accepts({ ...minimal, seasons: ['all_year'] }));
    assert(!accepts({ ...minimal, seasons: ['winter, summer'] }));
});

Deno.test('outfit_request: Prompt optional, max. 500 Zeichen nach dem Trimmen', () => {
    assert(accepts({ ...minimal, prompt: 'a'.repeat(500) }));
    assert(accepts({ ...minimal, prompt: `  ${'a'.repeat(500)}  ` }));
    assert(!accepts({ ...minimal, prompt: 'a'.repeat(501) }));
});

Deno.test('outfit_request: Verlauf mit gültigem Eintrag', () => {
    const parsed = outfit_request.parse({ ...minimal, history: [entry] });
    assertEquals(parsed.history.length, 1);
});

Deno.test('outfit_request: max. 3 Einträge im Verlauf', () => {
    assert(accepts({ ...minimal, history: [entry, entry, entry] }));
    assert(!accepts({ ...minimal, history: [entry, entry, entry, entry] }));
});

Deno.test('outfit_request: Filter im Verlauf brauchen alle Layer', () => {
    const { outer: _, ...without_outer } = filters;
    assert(!accepts({ ...minimal, history: [{ ...entry, filters: without_outer }] }));
});

Deno.test('outfit_request: Filter im Verlauf nur mit gültigen Werten', () => {
    const bad = { ...filters, shoes: { ...filters.shoes, colors: ['not_a_color'] } };
    assert(!accepts({ ...minimal, history: [{ ...entry, filters: bad }] }));
});

Deno.test('outfit_request: Einträge im Verlauf haben keinen eigenen Verlauf', () => {
    const nested = { ...entry, request: { ...entry.request, history: [entry] } };
    const parsed = outfit_request.parse({ ...minimal, history: [nested] });
    assertEquals('history' in parsed.history[0].request, false);
});
