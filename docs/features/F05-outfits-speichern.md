# F05 Outfits speichern · SCRUM-45 · MVP
Braucht F04. Basis für spätere Empfehlungen und Social.

## Stories
- Aktuelles Swiper-Outfit unter einem Namen speichern.
- Gespeicherte Outfits als Liste sehen und öffnen.
- Outfit umbenennen oder löschen.

## Akzeptanz
- [ ] Speichern aus dem Swiper mit Namensdialog (`name` in DB optional)
- [ ] Genau ein Teil je Layer (PK erzwingt)
- [ ] Liste aller Outfits mit Bildvorschau
- [ ] Outfit öffnen lädt die Kombination in den Swiper
- [ ] Umbenennen, Löschen
- [ ] Favoriten, Sortierung
- [ ] Enthaltenes Garment gelöscht → Outfit weg (Trigger), vorher Alert

## Ist-Stand
- `OutfitService` (`frontend/src/app/supabase/services/outfit.service.ts`): `getAll`, `getById`, `getItems`, `create`, `saveItems` (RPC `save_outfit`), `update`, `setFavorite`, `delete`.
- `getAll` sortiert Favoriten zuerst, danach neueste zuerst.
- Neues Outfit = `create` + `saveItems`. Nicht atomar: schlägt `saveItems` fehl, Outfit wieder löschen.
- Liste inkl. Teile in einem Request: `.select('id, name, created_at, outfit_items(layer, garments(*))')`
- `outfits.favorite` (bool, Default `false`) und `outfits.notes` (≤1000) seit SCRUM-156. UI fehlt noch.
- `outfits.season` (Hauptsaison, Pflicht beim Anlegen) und berechnetes Feld `is_complete` seit SCRUM-172. Der Speichern-Dialog muss die Saison abfragen.

## Offen
- Vorschau laut Confluence 3 Bilder, mit `outer`/`full_body` sind es 2–4.
- Figma-Links fehlen.

## Design 2026-12-19 · `frontend/claude/feat/scrum-217-looks-laden`

### Ziel
- Bestehendes Outfit im Swiper öffnen, Teile ändern, per „Look übernehmen“ dieselbe Outfit-ID überschreiben.
- Einstieg kommt von der Outfit-Detailseite (eigenes Ticket, andere Person).

### Nicht-Ziele
- Neues Outfit anlegen (wartet auf Detailseite), Detailseite selbst, Name/Saison/Notizen ändern.
- Antippen in der Looks-Liste öffnet den Swiper (läuft über die Detailseite).

### Verhalten
- Einstieg: `/tabs/styling?outfit=<id>`. Seite lädt Garments, dann `OutfitService.getItems(id)` und wählt je Ebene vor.
- Teil fehlt/gelöscht → Ebene auf Index 0; keine Jacke → „ohne Jacke“; `full_body` → Top-Ebene (Hose dadurch ausgeblendet).
- Bearbeiten-Modus: „Look übernehmen“ aktiv → `OutfitService.saveItems(id, items)` (RPC `save_outfit`, ersetzt atomar) → `NavController.back()`.
- Gespeichert wird: Jacke nur wenn gewählt; Top/Kleid; Hose nur ohne Kleid; Schuhe; leere Ebenen nie.
- Fehler beim Laden oder Speichern: Toast, Auswahl bleibt. Outfit nicht gefunden: Toast, normaler Modus.
- Ohne `?outfit`: unverändert, „Look übernehmen“ deaktiviert.
- Tab-Seite wird von Ionic gecacht: Query-Param bei jedem `ionViewWillEnter` neu lesen; ohne Param Bearbeiten-Modus verlassen.

### Ansätze
- **Gewählt: Query-Param `outfit=<id>`**: Reload-fest, Detailseite braucht nur die ID, Swiper lädt selbst.
- Router-State mit Garment-IDs: geht bei Reload verloren, Detailseite müsste Items mitschicken.
- Shared Service mit „aktuellem Outfit“: versteckter globaler Zustand, schwer testbar.

### Technik
- `styling-state.ts`: `selectionFromItems(slides, items)`, `itemsFromSelection(slides, selection)` (reine Funktionen, Tests).
- `OutfitItemInput` aus `outfit.service.ts` exportieren.
- `StylingPage`: Query-Param lesen, `editingOutfitId`-Signal, Speichern + Toast + Zurück (Tests mit gemocktem `OutfitService`, `ActivatedRoute`, `NavController`, `ToastController`).
