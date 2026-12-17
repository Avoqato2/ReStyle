import { assert, assertEquals } from 'jsr:@std/assert@^1';
import { z } from 'zod';

import { build_answer_schema } from '../../outfit-api/ai_calls/types_ai.ts';
import { IWardrobe } from '../../outfit-api/db_calls/types_db.ts';

// Garderobe mit allem außer Jacken.
const wardrobe: IWardrobe = {
    outer: [],
    top: [{ id: 'top-1', category: 'shirt', seasons: ['summer'], colors: ['white'] }],
    bottom: [{ id: 'bottom-1', category: 'jeans', seasons: ['summer'], colors: ['blue'] }],
    full_body: [{ id: 'full_body-1', category: 'dress', seasons: ['summer'], colors: ['red'] }],
    shoes: [
        { id: 'shoes-1', category: 'sneakers', seasons: ['summer'], colors: ['white'] },
        { id: 'shoes-2', category: 'boots', seasons: ['summer'], colors: ['black'] },
        { id: 'shoes-3', category: 'sandals', seasons: ['summer'], colors: ['brown'] },
        { id: 'shoes-4', category: 'heels', seasons: ['summer'], colors: ['red'] },
    ],
};
const schema = build_answer_schema(wardrobe);

const top_bottom = { outer: null, top: [{ id: 'top-1' }], bottom: [{ id: 'bottom-1' }], full_body: null, shoes: [{ id: 'shoes-1' }] };
const one_piece = { outer: null, top: null, bottom: null, full_body: [{ id: 'full_body-1' }], shoes: [{ id: 'shoes-1' }] };

function accepts(answer: unknown) {
    return schema.safeParse(answer).success;
}

Deno.test('Schema: Ober- + Unterteil + Schuhe ist gültig', () => {
    assert(accepts(top_bottom));
});

Deno.test('Schema: Einteiler + Schuhe ist gültig', () => {
    assert(accepts(one_piece));
});

Deno.test('Schema: Einteiler zusammen mit Ober- oder Unterteil ist ungültig', () => {
    assert(!accepts({ ...one_piece, top: [{ id: 'top-1' }] }));
    assert(!accepts({ ...one_piece, bottom: [{ id: 'bottom-1' }] }));
    assert(!accepts({ ...top_bottom, full_body: [{ id: 'full_body-1' }] }));
});

Deno.test('Schema: nur Ober- oder nur Unterteil ohne Einteiler ist ungültig', () => {
    assert(!accepts({ ...top_bottom, bottom: null }));
    assert(!accepts({ ...top_bottom, top: null }));
});

Deno.test('Schema: weder Einteiler noch Ober-/Unterteil ist ungültig', () => {
    assert(!accepts({ ...top_bottom, top: null, bottom: null }));
});

Deno.test('Schema: Schuhe sind Pflicht', () => {
    assert(!accepts({ ...top_bottom, shoes: null }));
    assert(!accepts({ ...top_bottom, shoes: [] }));
    const { shoes: _, ...without_shoes } = top_bottom;
    assert(!accepts(without_shoes));
});

Deno.test('Schema: Jacke ist optional', () => {
    assert(accepts({ ...top_bottom, outer: null }));
});

Deno.test('Schema: leerer Layer erlaubt nur null', () => {
    // Garderobe hat keine Jacken → keine ID wählbar
    assert(!accepts({ ...top_bottom, outer: [{ id: 'outer-1' }] }));
});

Deno.test('Schema: erfundene ID ist ungültig', () => {
    assert(!accepts({ ...top_bottom, shoes: [{ id: 'shoes-99' }] }));
});

Deno.test('Schema: ID aus einem anderen Layer ist ungültig', () => {
    assert(!accepts({ ...top_bottom, shoes: [{ id: 'top-1' }] }));
});

Deno.test('Schema: 1 bis 3 Picks pro Layer', () => {
    assert(accepts({ ...top_bottom, shoes: [{ id: 'shoes-1' }, { id: 'shoes-2' }, { id: 'shoes-3' }] }));
    assert(!accepts({ ...top_bottom, shoes: [{ id: 'shoes-1' }, { id: 'shoes-2' }, { id: 'shoes-3' }, { id: 'shoes-4' }] }));
});

Deno.test('Schema: Farben optional, aber nur echte Farbwerte', () => {
    assert(accepts({ ...top_bottom, shoes: [{ id: 'shoes-1', colors: ['white'] }] }));
    assert(!accepts({ ...top_bottom, shoes: [{ id: 'shoes-1', colors: ['not_a_color'] }] }));
});

Deno.test('Schema: Layer ohne Zeilen akzeptiert null, auch für Pflicht-Kombination', () => {
    // nur Einteiler vorhanden → top/bottom sind leer und nur null erlaubt
    const only_dress = build_answer_schema({ ...wardrobe, top: [], bottom: [] });
    assert(only_dress.safeParse(one_piece).success);
    assert(!only_dress.safeParse(top_bottom).success);
});

Deno.test('Schema: lässt sich als JSON-Schema für Gemini ausgeben', () => {
    const json = z.toJSONSchema(schema) as { properties?: Record<string, unknown> };
    assertEquals(Object.keys(json.properties ?? {}).sort(), ['bottom', 'full_body', 'outer', 'shoes', 'top']);
});
