import { assertEquals } from 'jsr:@std/assert@^1';

import { IAiAnswer, picks_to_filters } from '../../outfit-api/ai_calls/filters.ts';
import { IWardrobe } from '../../outfit-api/db_calls/types_db.ts';
import { IGarmentFilter } from '../../outfit-api/types_index.ts';

// Gruppierte Garderobe, wie sie die KI zur Auswahl bekommt.
const wardrobe: IWardrobe = {
    outer: [{ id: 'outer-1', category: 'coat', seasons: ['autumn', 'winter'], colors: ['black', 'beige'] }],
    top: [
        { id: 'top-1', category: 'shirt', seasons: ['spring', 'summer'], colors: ['white', 'blue'] },
        { id: 'top-2', category: 'sweater', seasons: ['autumn', 'winter'], colors: ['grey'] },
    ],
    bottom: [{ id: 'bottom-1', category: 'jeans', seasons: ['autumn', 'winter', 'spring'], colors: ['blue'] }],
    full_body: [{ id: 'full_body-1', category: 'dress', seasons: ['summer'], colors: ['red'] }],
    shoes: [
        { id: 'shoes-1', category: 'boots', seasons: ['winter'], colors: ['black', 'brown'] },
        { id: 'shoes-2', category: 'sneakers', seasons: ['spring', 'summer'], colors: ['white'] },
    ],
};

const nothing: IAiAnswer = { outer: null, top: null, bottom: null, full_body: null, shoes: null };

// Reihenfolge in den Filtern ist egal (Mengen), deshalb sortiert vergleichen.
function sorted(filter: IGarmentFilter | null) {
    if (!filter) return null;
    return {
        layers: [...filter.layers].sort(),
        categories: [...filter.categories].sort(),
        colors: [...filter.colors].sort(),
        seasons: [...filter.seasons].sort(),
    };
}

Deno.test('picks_to_filters: Ergebnis hat immer alle 5 Layer, nicht gewählte = null', () => {
    const filters = picks_to_filters({ ...nothing, shoes: [{ id: 'shoes-1' }] }, wardrobe, []);
    assertEquals(Object.keys(filters).sort(), ['bottom', 'full_body', 'outer', 'shoes', 'top']);
    assertEquals(filters.top, null);
    assertEquals(filters.outer, null);
});

Deno.test('picks_to_filters: leere Pick-Liste = null', () => {
    const filters = picks_to_filters({ ...nothing, shoes: [] }, wardrobe, []);
    assertEquals(filters.shoes, null);
});

Deno.test('picks_to_filters: eine Zeile ohne Farbwahl → Kategorie, alle Farben und Saisons der Zeile', () => {
    const filters = picks_to_filters({ ...nothing, shoes: [{ id: 'shoes-1' }] }, wardrobe, []);
    assertEquals(sorted(filters.shoes), {
        layers: ['shoes'], categories: ['boots'], colors: ['black', 'brown'], seasons: ['winter'],
    });
});

Deno.test('picks_to_filters: mehrere Zeilen → Kategorien, Farben und Saisons werden vereinigt', () => {
    const filters = picks_to_filters({ ...nothing, top: [{ id: 'top-1' }, { id: 'top-2' }] }, wardrobe, []);
    assertEquals(sorted(filters.top), {
        layers: ['top'],
        categories: ['shirt', 'sweater'],
        colors: ['blue', 'grey', 'white'],
        seasons: ['autumn', 'spring', 'summer', 'winter'],
    });
});

Deno.test('picks_to_filters: gewählte Farben grenzen die Zeile ein', () => {
    const filters = picks_to_filters({ ...nothing, shoes: [{ id: 'shoes-1', colors: ['brown'] }] }, wardrobe, []);
    assertEquals(sorted(filters.shoes)?.colors, ['brown']);
});

Deno.test('picks_to_filters: fremde Farben werden verworfen, gültige bleiben', () => {
    const filters = picks_to_filters({ ...nothing, shoes: [{ id: 'shoes-1', colors: ['brown', 'pink'] }] }, wardrobe, []);
    assertEquals(sorted(filters.shoes)?.colors, ['brown']);
});

Deno.test('picks_to_filters: nur fremde Farben = alle Farben der Zeile', () => {
    const filters = picks_to_filters({ ...nothing, shoes: [{ id: 'shoes-1', colors: ['pink'] }] }, wardrobe, []);
    assertEquals(sorted(filters.shoes)?.colors, ['black', 'brown']);
});

Deno.test('picks_to_filters: leere Farbliste = alle Farben der Zeile', () => {
    const filters = picks_to_filters({ ...nothing, shoes: [{ id: 'shoes-1', colors: [] }] }, wardrobe, []);
    assertEquals(sorted(filters.shoes)?.colors, ['black', 'brown']);
});

Deno.test('picks_to_filters: Farbwahl gilt nur für ihre Zeile', () => {
    const answer = { ...nothing, shoes: [{ id: 'shoes-1', colors: ['brown' as const] }, { id: 'shoes-2' }] };
    const filters = picks_to_filters(answer, wardrobe, []);
    assertEquals(sorted(filters.shoes)?.colors, ['brown', 'white']);
});

Deno.test('picks_to_filters: Saisons nur aus der Auswahl (Schnittmenge)', () => {
    const filters = picks_to_filters({ ...nothing, bottom: [{ id: 'bottom-1' }] }, wardrobe, ['winter', 'summer']);
    assertEquals(sorted(filters.bottom)?.seasons, ['winter']);
});

Deno.test('picks_to_filters: Schnittmenge über mehrere Zeilen', () => {
    const filters = picks_to_filters({ ...nothing, top: [{ id: 'top-1' }, { id: 'top-2' }] }, wardrobe, ['summer', 'winter']);
    assertEquals(sorted(filters.top)?.seasons, ['summer', 'winter']);
});

Deno.test('picks_to_filters: unbekannte ID wird ignoriert, nur unbekannte = null', () => {
    const mixed = picks_to_filters({ ...nothing, shoes: [{ id: 'shoes-99' }, { id: 'shoes-2' }] }, wardrobe, []);
    assertEquals(sorted(mixed.shoes)?.categories, ['sneakers']);
    const unknown = picks_to_filters({ ...nothing, shoes: [{ id: 'shoes-99' }] }, wardrobe, []);
    assertEquals(unknown.shoes, null);
});

Deno.test('picks_to_filters: ID aus einem anderen Layer zählt nicht', () => {
    const filters = picks_to_filters({ ...nothing, shoes: [{ id: 'top-1' }] }, wardrobe, []);
    assertEquals(filters.shoes, null);
});

Deno.test('picks_to_filters: jeder Layer filtert nur auf sich selbst', () => {
    const answer = { ...nothing, full_body: [{ id: 'full_body-1' }], shoes: [{ id: 'shoes-2' }] };
    const filters = picks_to_filters(answer, wardrobe, []);
    assertEquals(filters.full_body?.layers, ['full_body']);
    assertEquals(filters.shoes?.layers, ['shoes']);
});
