# F01 Digitale Garderobe · SCRUM-35 · MVP
Braucht F00. Basis für F02–F05. User baut eine digitale Kopie seines Kleiderschranks.

## Stories
- Kleidungsstück fotografieren oder aus der Galerie wählen.
- Alle Teile in einer Übersicht sehen.
- Teil bearbeiten oder löschen.

## Akzeptanz
- [ ] Foto via Kamera oder Galerie (Capacitor Camera)
- [ ] Bild komprimiert als Datei in Bucket `garments` (`{user_id}/…`), Datensatz in `garments`
- [ ] Übersicht als Grid mit Bildern (Signed URLs)
- [ ] Detailansicht mit Bearbeiten und Löschen
- [ ] Löschen entfernt auch das Bild aus Storage. Vorher Hinweis, dass betroffene Outfits mitgelöscht werden
- [ ] User sieht nur eigene Teile (RLS)

## Ist-Stand
- `GarmentService` (`frontend/src/app/supabase/services/garment.service.ts`): `getAll`, `getById`, `create`, `createWithImage` (Upload + Insert), `update`, `delete(id, { deleteOutfits })` (RPC `delete_garment` + Bild löschen), `getAffectedOutfitIds`, `getImageUrls` (Signed URLs). Fehlt: Bild austauschen.
- `PhotoService` (`frontend/src/app/services/photo.service.ts`): `Camera.takePhoto` → Hintergrund entfernen (`@imgly/background-removal`) → WebP (Qualität 0.6) → lokal in Filesystem + Preferences. Noch kein Upload, keine Galerie-Auswahl.

## Muster
ID vorher per `crypto.randomUUID()` → Pfad `{user_id}/{id}.webp` → Upload → Insert mit `id` + `image_path` → bei Insert-Fehler Datei löschen.

## Offen
- Grid oder Liste: entscheidet Design-Team. Figma-Links fehlen.
- Edge Cases in Confluence leer.

## Design: Garment löschen mit Outfit-Auswahl (2026-11-18, `backend/claude/feat/SCRUM-124-garment-image-handling`)

Entscheidung: Beim Löschen eines Garments wählt der User für alle betroffenen Outfits gemeinsam:
- **Outfits mitlöschen:** alle Outfits, die das Garment enthalten, werden gelöscht.
- **Nur Garment entfernen:** Outfits bleiben unvollständig bestehen. Outfits, die dadurch leer würden, werden automatisch gelöscht.

Ersetzt die bisherige Regel aus SCRUM-56 („Garment löschen löscht alle Outfits mit diesem Garment“).
Umfang: Migration + `GarmentService`. Buttons/Dialog sind nicht Teil davon.

### Datenbank
- Trigger `garments_delete_outfits` bleibt, Funktion `delete_outfits_with_garment()` löscht nur noch Outfits,
  deren einziges Item das Garment ist. Restliche Items entfernt der bestehende FK `on delete cascade`.
  Gilt für jedes Löschen einzelner Garments, also auch für direktes `delete` auf `garments`.
  Grenze: Löscht ein Statement mehrere Garments eines Outfits gleichzeitig, kann ein leeres Outfit
  übrig bleiben (Row-Trigger laufen vor den FK-Cascades). Die App löscht nur einzeln.
- Neue RPC `delete_garment(p_garment_id uuid, p_delete_outfits boolean) returns text`
  (`security invoker`, `search_path = ''`, nur `authenticated`):
  bei `true` zuerst alle Outfits mit dem Garment löschen, dann das Garment. Atomar.
  Gibt `image_path` zurück. Garment nicht gefunden (oder fremd, RLS) → Fehler.
- Verworfen: Aufräumen leerer Outfits per Trigger auf `outfit_items`. `save_outfit` löscht zuerst alle Items
  und würde so das Outfit mitlöschen.

### GarmentService
- `getAffectedOutfitIds(garmentId): Promise<string[]>`: Outfits mit diesem Garment, für den Warnhinweis.
- `delete(id, { deleteOutfits })`: ruft `delete_garment`, entfernt danach das Bild aus Storage.
  Fehler beim Bild-Löschen werden ignoriert (Datensatz ist schon weg, übrig bleibt höchstens eine Datei).
- `getImageUrls(paths: string[]): Promise<Record<string, string>>`: Signed URLs (1 h) für Grid/Swiper,
  ein Request per `createSignedUrls`. Leere Liste → `{}` ohne Request.
- Nicht enthalten: Bild eines Garments austauschen (wartet auf Team-Entscheidung, ob „Bearbeiten“ das Bild umfasst).

### Tests
- Vitest für die Service-Methoden.
- Migration: `supabase db reset` + manueller SQL-Check beider Varianten und des Leer-Falls.

## Design 2026-12-16: Teil hinzufügen auf Android (Branch `frontend/claude/bugfix/SCRUM-195-android-quick-testfixes`)
- Problem: Nach dem Foto bricht „Teil hinzufügen“ ohne Meldung ab. `onnxruntime-web` (über `@imgly/background-removal`)
  lädt `ort-wasm-simd-threaded.jsep.wasm` relativ zum Chunk von `https://localhost/`. Die Datei ist nicht im Build → 404 →
  `no available backend found`. Der `catch` in `add-garment.page.ts` springt dann still zurück.
- Entscheidung:
  - `angular.json` → `assets`: `ort-wasm-simd-threaded.jsep.*` aus `node_modules/onnxruntime-web/dist` nach `/` kopieren.
    Nur eine `onnxruntime-web`-Version installiert (1.21.0), Datei und JS passen damit zusammen.
    Bei Update von `onnxruntime-web`/`@imgly/background-removal`: Dateinamen in `dist/` prüfen, Glob ggf. anpassen.
  - `add-garment.page.ts` → `pickImage()`-`catch`: Toast „Foto konnte nicht verarbeitet werden“ vor `navCtrl.back()`
    (Ionic `ToastController`).
- Verworfen:
  - Ohne Freistellung mit Originalfoto weiter: ändert Feature-Verhalten, Team-Entscheidung.
  - `ort.env.wasm.wasmPaths` im Code: mehr Code, hängt an imgly-Interna.
- Nicht enthalten: Avatar-Upload, Konto löschen, Profil-Meldung bei leerem `display_name`, Google-Kontoauswahl, Passwort-vergessen-Deep-Link.
