import { assertEquals, assertRejects } from 'jsr:@std/assert@^1';
import { SupabaseClient } from '@supabase/supabase-js';

import {
    check_complete,
    db_garments,
    filterBySeasons,
    group_Wardrobe,
    remove_bottom_or_top,
} from '../../outfit-api/db_calls/db-handler.ts';
import { IGarmentRow } from '../../outfit-api/db_calls/types_db.ts';

// Nachgebauter Supabase-Client: from('garments').select(...) liefert data + error wie die echte DB.
function fake_supabase(rows: unknown, error: unknown = null): SupabaseClient {
    return { from: () => ({ select: () => Promise.resolve({ data: rows, error }) }) } as unknown as SupabaseClient;
}

const boots_black: IGarmentRow = { layer: 'shoes', category: 'boots', seasons: ['winter', 'autumn'], colors: ['black'] };
const boots_brown: IGarmentRow = { layer: 'shoes', category: 'boots', seasons: ['autumn', 'winter'], colors: ['brown', 'black'] };
const sneakers: IGarmentRow = { layer: 'shoes', category: 'sneakers', seasons: ['summer'], colors: ['white'] };
const dress: IGarmentRow = { layer: 'full_body', category: 'dress', seasons: ['summer'], colors: ['blue'] };
const shirt: IGarmentRow = { layer: 'top', category: 'shirt', seasons: ['winter'], colors: ['white'] };
const jeans: IGarmentRow = { layer: 'bottom', category: 'jeans', seasons: ['summer'], colors: ['blue'] };

// --- group_Wardrobe ---

Deno.test('group_Wardrobe: gleiche Kategorie + Saisons (Reihenfolge egal) werden eine Zeile, Farben ohne Doppelte', () => {
    const wardrobe = group_Wardrobe([boots_black, boots_brown]);
    assertEquals(wardrobe.shoes, [
        { id: 'shoes-1', category: 'boots', seasons: ['autumn', 'winter'], colors: ['black', 'brown'] },
    ]);
});

Deno.test('group_Wardrobe: andere Kategorie = eigene Zeile, IDs fortlaufend', () => {
    const wardrobe = group_Wardrobe([boots_black, sneakers]);
    assertEquals(wardrobe.shoes.map((r) => r.id), ['shoes-1', 'shoes-2']);
});

Deno.test('group_Wardrobe: leere Garderobe hat alle Layer als leere Arrays', () => {
    assertEquals(group_Wardrobe([]), { outer: [], top: [], bottom: [], full_body: [], shoes: [] });
});

// --- check_complete ---

Deno.test('check_complete: leere Garderobe', () => {
    assertEquals(check_complete(group_Wardrobe([])), ['shoes', 'top', 'bottom']);
});

Deno.test('check_complete: Schuhe + Einteiler reicht', () => {
    assertEquals(check_complete(group_Wardrobe([sneakers, dress])), []);
});

Deno.test('check_complete: Schuhe + Ober- + Unterteil reicht', () => {
    assertEquals(check_complete(group_Wardrobe([sneakers, shirt, jeans])), []);
});

Deno.test('check_complete: Einteiler + nur Oberteil reicht', () => {
    assertEquals(check_complete(group_Wardrobe([sneakers, dress, shirt])), []);
});

Deno.test('check_complete: Unterteil fehlt', () => {
    assertEquals(check_complete(group_Wardrobe([sneakers, shirt])), ['bottom']);
});

Deno.test('check_complete: Schuhe fehlen', () => {
    assertEquals(check_complete(group_Wardrobe([dress])), ['shoes']);
});

// --- filterBySeasons ---

Deno.test('filterBySeasons: keine Auswahl = alle', () => {
    assertEquals(filterBySeasons([boots_black, sneakers], []).length, 2);
});

Deno.test('filterBySeasons: mindestens eine Saison muss passen', () => {
    assertEquals(filterBySeasons([boots_black, sneakers, dress], ['winter', 'spring']), [boots_black]);
});

// --- remove_bottom_or_top ---

Deno.test('remove_bottom_or_top: beide da = unverändert', () => {
    const wardrobe = group_Wardrobe([sneakers, shirt, jeans]);
    assertEquals(remove_bottom_or_top(wardrobe), wardrobe);
});

Deno.test('remove_bottom_or_top: nur Oberteil = beide leer', () => {
    const result = remove_bottom_or_top(group_Wardrobe([sneakers, dress, shirt]));
    assertEquals(result.top, []);
    assertEquals(result.bottom, []);
    assertEquals(result.full_body.length, 1);
});

// --- db_garments ---

Deno.test('db_garments: ganze Garderobe unvollständig → ohne seasons', async () => {
    const result = await db_garments(fake_supabase([dress]), ['summer']);
    assertEquals(result, { ok: false, missing: ['shoes'] });
});

Deno.test('db_garments: erst durch Saisonfilter unvollständig → mit seasons', async () => {
    const result = await db_garments(fake_supabase([sneakers, dress]), ['winter']);
    assertEquals(result, { ok: false, missing: ['shoes', 'top', 'bottom'], seasons: ['winter'] });
});

Deno.test('db_garments: vollständig → gruppierte Garderobe', async () => {
    const result = await db_garments(fake_supabase([sneakers, dress]), ['summer']);
    assertEquals(result, {
        ok: true,
        wardrobe: {
            outer: [], top: [], bottom: [],
            full_body: [{ id: 'full_body-1', category: 'dress', seasons: ['summer'], colors: ['blue'] }],
            shoes: [{ id: 'shoes-1', category: 'sneakers', seasons: ['summer'], colors: ['white'] }],
        },
    });
});

Deno.test('db_garments: Oberteil ohne Unterteil geht nicht an die KI', async () => {
    const result = await db_garments(fake_supabase([sneakers, dress, shirt]), []);
    assertEquals(result.ok && result.wardrobe.top, []);
});

Deno.test('db_garments: DB-Fehler wird weitergeworfen', async () => {
    const db_error = { message: 'db down' };
    const thrown = await assertRejects(() => db_garments(fake_supabase(null, db_error), []));
    assertEquals(thrown, db_error); // genau der DB-Fehler, nicht ein Folgefehler
});

Deno.test('db_garments: ungültige Daten aus der DB werden abgelehnt', async () => {
    const invalid = [{ layer: 'shoes', category: 'boots', seasons: ['winter'], colors: ['not_a_color'] }];
    await assertRejects(() => db_garments(fake_supabase(invalid), []), Error, 'DB-Daten konnten nicht validiert werden');
});
