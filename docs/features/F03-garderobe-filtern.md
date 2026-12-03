# F03 Garderobe filtern · SCRUM-43 · MVP
Braucht F02. Filterlogik so bauen, dass F04 sie wiederverwendet.

## Stories
- Nur Winterjacken sehen. Alle blauen Oberteile sehen.
- Nach Kleidungsstücken suchen.
- Mehrere Filter kombinieren und zurücksetzen.

## Akzeptanz
- [ ] Garments filtern: Layer, Kategorie, Farbe, Saison, Favoriten (nicht Marke, Material; SCRUM-170)
- [ ] Outfits filtern: Saison, Status (vollständig / unvollständig / alle), Favoriten
- [ ] Mehrere Filter kombinierbar (UND)
- [ ] Aktive Filter sichtbar, einzeln und gesamt entfernbar
- [ ] Suche nach Name (Garments und Outfits)
- [ ] Leerzustand mit Hinweis, wenn nichts passt

## Technik
- Serverseitig über Supabase: `.eq()` für Skalare. Arrays (`colors`, `seasons`): `.contains()` = alle Werte, `.overlaps()` = mind. einer. GIN-Indizes vorhanden.

## Design Backend-Filter (2026-12-02, SCRUM-170, `backend/claude/feat/SCRUM-172-outfit-season-status`)

Entscheidungen:
- Zwischen Filtern UND, mehrere Werte innerhalb eines Filters ODER.
- Outfits bekommen eine Hauptsaison, Pflicht beim Anlegen. Der Saison-Filter nutzt nur sie.
- Vollständig = `shoes` und dazu `full_body` oder `top` + `bottom`, `outer` optional.
  Wird berechnet, nicht gespeichert: Eine Spalte würde bei `save_outfit`, Garment-Löschen und FK-Cascade veralten.
- Outfits ohne Namen werden von der Suche nie gefunden.

Datenbank (eine Migration):
- `outfits.season public.garment_season not null`, ohne Default (Prod hatte noch keine Outfits).
- `public.is_complete(o public.outfits) returns boolean`, `stable security invoker set search_path = ''`.
  PostgREST behandelt sie als berechnetes Feld: `select('*, is_complete')`, `.eq('is_complete', true)`. RLS von `outfit_items` greift automatisch.
- `seed.sql`: Annas Outfits erhalten `autumn`, `transitional_season`, `summer`.

Services: optionaler Filter in `getAll`, ohne Filter Verhalten wie bisher. Sortierung bleibt (Favoriten, dann neueste).

```ts
type GarmentFilter = {
  layers?: Enums<'garment_layer'>[];        // .in()
  categories?: Enums<'garment_category'>[]; // .in()
  colors?: Enums<'garment_color'>[];        // .overlaps()
  seasons?: Enums<'garment_season'>[];      // .overlaps()
  favorite?: boolean;                       // .eq()
  search?: string;                          // .ilike('name', '%…%')
};
type OutfitFilter = {
  seasons?: Enums<'garment_season'>[];      // .in('season')
  status?: 'complete' | 'incomplete';       // .eq('is_complete', …), fehlt = alle
  favorite?: boolean;
  search?: string;
};
```

- Leeres Array oder leerer Suchtext = kein Filter. `%` und `_` im Suchtext werden escaped.
- `OutfitService.getAll` liefert `is_complete` mit. Typisieren die generierten Types das berechnete Feld nicht, eigener Typ `Outfit & { is_complete: boolean }`.
- Tests: Unit (Mock prüft Filteraufrufe, leere Filter, Escaping), Integration (`is_complete` mit Seed- und unvollständigem Outfit, Insert ohne `season` scheitert).

## Offen
- Figma-Links fehlen.
