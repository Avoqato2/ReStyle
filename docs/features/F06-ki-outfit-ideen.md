# F06 KI-Outfit-Ideen · Epic SCRUM-193 · Story SCRUM-194
Braucht F01–F04. User beschreibt Anlass/Saison/Stil, die KI liefert pro Layer einen Filter aus der eigenen Garderobe, der Swiper (F04) zeigt das Ergebnis.

> AGENTS.md führt Outfit-Empfehlungen noch als Out of Scope. Laut Team besprochen, AGENTS.md wird nachgezogen.

## Stories
- Im Reiter „Ideen“ Chips wählen (Anlass, Saison, Stil, eigene über „+ Eigenes“) und optional die Situation als Text beschreiben.
- Pro Layer einen Filtervorschlag sehen und mit „Filter anwenden“ in den Swiper übernehmen.
- Anfrage jederzeit anpassen („Prompt anpassen“), die KI berücksichtigt die letzten Runden.

## Akzeptanz
- [x] Jeder Vorschlag trifft mind. ein vorhandenes Garment pro vorgeschlagenem Layer
- [x] Vorschlag = `shoes` + (`full_body` ODER `top` + `bottom`), `outer` optional
- [x] Garderobe ohne vollständiges Outfit → Fehler `incomplete_wardrobe` ohne KI-Aufruf
- [x] Nur eingeloggte User, Key nie in der App
- [x] Chat wird nicht gespeichert (Verlauf nur im Client)
- [ ] Ideen-Screen (Frontend)

## Design (2026-12-13, Umsetzung 2026-12-17, `backend/human/feat/SCRUM-194-AI-API`)

Entscheidungen:
- Edge Function `outfit-api`, `verify_jwt = false` in `config.toml`. Auth + CORS über `@supabase/server` `withSupabase({ auth: 'user' })`: prüft den User-JWT, `ctx.supabase` läuft mit User-Token (RLS). `ctx.supabaseAdmin` nicht verwenden.
- Vercel AI SDK (`ai`, `@ai-sdk/google`, `zod`), `generateText` + `Output.object`. Modell per Env austauschbar (`MODEL`). Supabase-AI-Lib (`Supabase.ai.Session`) scheidet aus: nur Embeddings bzw. selbst gehostete LLMs.
- KI liefert nur JSON, keinen Freitext. Kein Themen-Check, keine Rückfragen. Freitext im Prompt gilt nur als Situationsbeschreibung (Regel im System-Prompt).
- KI sieht eine Zusammenfassung der Garderobe (nur Enum-Werte, keine Namen/IDs/Notizen/Marken/Fotos) und wählt Zeilen-IDs statt freier Werte.
- Saison-Chips sind hart, Mehrfachauswahl möglich (z. B. Herbst + Winter). Ein Garment zählt, wenn seine `seasons` mind. eine gewählte Saison enthalten (wie `.overlaps()` in F03). Keine Saison gewählt = alle Garments.
- Verlauf kommt vom Client (stateless), max. 3 Einträge. Nichts in der DB.
- Kein Limit pro User (Backlog). Gemini 429 → Fehler `rate_limited`.
- Gender/Fit-Preferences aus dem Prototyp entfallen (KI wählt nur aus dem eigenen Schrank). Bildanalyse aus dem Prototyp nicht Teil von F06.

Ablauf pro Request:
1. `withSupabase`: `OPTIONS` → CORS, JWT prüfen → 401.
2. Body validieren (Zod, ungültiges JSON eingeschlossen) → 400 `invalid_input`.
3. Garments des Users laden (`layer, category, seasons, colors`, RLS), Zod-Prüfung der DB-Zeilen.
4. Vollständigkeit der ganzen Garderobe prüfen (Regel wie `public.is_complete`) → 422 `incomplete_wardrobe` mit `missing`.
5. Nach gewählten Saisons filtern, gruppieren, erneut prüfen → 422 mit `missing` + `seasons`.
6. Ober- ohne Unterteil (oder umgekehrt): beide leeren, KI kann dann nur `full_body` wählen.
7. Antwort-Schema aus der Garderobe bauen, Gemini aufrufen (`maxRetries: 0`, Timeout `TIMEOUT_MS`, bei ungültiger Antwort 1 eigener Retry).
8. Picks → Filter pro Layer → 200 `{ filters }`.

Request:
```ts
type IdeaRequest = {
  occasions: string[];                   // Chips inkl. eigene, max. 10, je 1–30 Zeichen (getrimmt)
  seasons: Enums<'garment_season'>[];    // Saison-Chips, max. 5
  styles: string[];                      // wie occasions
  prompt?: string;                       // ≤ 500 Zeichen (getrimmt)
  history?: { request: Omit<IdeaRequest, 'history'>; filters: IdeaFilters }[]; // max. 3, älteste zuerst, Default []
};
```
Verlauf enthält aufgelöste Filter, keine Zeilen-IDs (IDs gelten nur für einen Request, Garderobe kann sich ändern).
Verlauf dient zum Verfeinern: die neue Anfrage ändert den letzten Vorschlag (z. B. „wärmer“), kein eigener „andere Idee“-Modus (eigene Annahme, im Mockup nicht vorgesehen).
An die KI geht `{ request, wardrobe }`, der Verlauf liegt in `request.history`.

Prototyp (`ai`, `@ai-sdk/google`, Zod-Schemas `Outfit`/`SlotFilter`, `safeCall`-Fehlertypen) liegt nicht im Repo, nur Referenz für Prompt-Regeln und Fehlerbehandlung. Übernommen: Enum-Schemas, Kategorie↔Layer-Regel, `full_body` XOR `top`+`bottom`, Fehlerklassifizierung (Schema/429/Timeout). Nicht übernommen: `reply`/`title`, Themen-Check, Rückfrage, Gender/Fit, Bildanalyse, `node:fs`/Ergebnis-Dateien.

Garderobe an die KI: pro Layer gruppiert nach `category` + exakt gleichem `seasons`-Set (sortiert), Farben vereinigt, IDs pro Request:
```json
{ "shoes": [
  { "id": "shoes-1", "category": "boots", "seasons": ["winter"], "colors": ["green", "blue", "red"] },
  { "id": "shoes-2", "category": "boots", "seasons": ["autumn", "winter"], "colors": ["black"] }
] }
```

Antwort der KI (Zod, pro Request gebaut, `build_answer_schema`):
```ts
type Pick = { id: /* z.enum(IDs dieses Layers) */ string; colors?: Enums<'garment_color'>[] };
type AiAnswer = {
  outer: Pick[] | null;      // optional
  top: Pick[] | null;        // null wenn full_body
  bottom: Pick[] | null;     // null wenn full_body
  full_body: Pick[] | null;  // nur statt top + bottom
  shoes: Pick[];             // Pflicht
};
```
- Layer ohne Zeilen: Schema erlaubt nur `null`.
- `full_body` XOR `top` + `bottom` per `.refine`. Gemini sieht die Regel nur im Prompt, das SDK prüft danach.
- 1–3 Picks pro Layer. Prompt verlangt 2–3 bei passender Auswahl, möglichst verschiedene Kategorien.
- `colors` optional, Prompt: nur eingrenzen, wenn eine Farbe nicht passt. Fremde Farben verwirft die Function, leer/nur fremde = alle Farben der Zeile.

Antwort an die App (200):
```ts
type IdeaFilters = Record<Enums<'garment_layer'>, { layers; categories; colors; seasons } | null>; // passt in GarmentFilter
// layers = [layer], categories/colors = Vereinigung der Picks
// seasons = Vereinigung der Pick-Saisons ∩ gewählte Saisons (ohne Saison-Chips: nur Vereinigung)
```
Schnittmenge ist nie leer, weil jede Zeile nach den gewählten Saisons vorgefiltert ist. Eine Zeile `autumn, winter` bringt bei Auswahl „winter“ keine reinen Herbstteile in den Swiper.
Vereinigung über unabhängige Dimensionen kann breiter treffen als die Einzelzeilen, trifft aber nie 0.

Fehler (`{ error, missing?, seasons? }`):
| Status | `error` | Wann |
|---|---|---|
| 400 | `invalid_input` | Body ungültig oder kein JSON |
| 401 | – | kein/ungültiger User-JWT (Body von `withSupabase`, anderes Format) |
| 422 | `incomplete_wardrobe` | `missing`: `shoes` und/oder `top`/`bottom` (wenn kein `full_body`). `seasons` nur, wenn erst die Saisonwahl das Outfit unmöglich macht |
| 429 | `rate_limited` | Gemini 429 (auch im `RetryError`), kein Retry |
| 504 | `timeout` | `TIMEOUT_MS` überschritten (Default 30 s), kein Retry |
| 502 | `ai_failed` | Antwort passt nach 1 Retry nicht zum Schema (`NoObjectGeneratedError`/`NoOutputGeneratedError`) |
| 500 | `internal_error` | alles andere (DB, ungültige DB-Daten, sonstige KI-Fehler). Details nur im Log |

Struktur `backend/supabase/functions/outfit-api/`:
- `index.ts`: Auth (`withSupabase`), Request prüfen, Ablauf, Fehler-Mapping
- `types_index.ts`: Request-Schema inkl. Verlauf, `garment_filter`, `idea_filters`
- `db_calls/types_db.ts`: Enums, `garmentRow`, `IWardrobe`
- `db_calls/db-handler.ts`: `db_garments` (Laden, Saisonfilter, Gruppieren, Vollständigkeit) → `{ ok, wardrobe } | { ok: false, missing, seasons? }`
- `ai_calls/model.ts`: Provider + Modell aus Env
- `ai_calls/prompts.ts`: System-Prompt (Layer-Namen aus dem Enum)
- `ai_calls/types_ai.ts`: `build_answer_schema`, Timeout
- `ai_calls/ai-outfit-rec.ts`: Gemini-Aufruf + 1 Retry bei ungültiger Antwort
- `ai_calls/filters.ts`: Picks → `IdeaFilters`
- `ai_calls/ai-errors.ts`: KI-Fehler → 429/504/502

Env (lokal `functions/.env`, gitignored, Vorlage `.env.example`; Prod: Supabase-Secrets, kein Redeploy nötig):
- `GOOGLE_GENERATIVE_AI_API_KEY`: liest `@ai-sdk/google` automatisch
- `MODEL`: Default `gemini-3.5-flash-lite`, muss strukturierte Ausgabe können
- `TIMEOUT_MS`: Default 30000

Tests (`backend/supabase/functions/tests/outfit-api/*.test.ts`, keine echten KI-Aufrufe):
- `deno task test` (= `deno test --allow-sys=hostname tests/`, `ai` liest beim Laden den Hostnamen)
- Abgedeckt: Gruppieren, Vollständigkeit, Saisonfilter, `db_garments` (nachgebauter Client), Antwort-Schema, Request-Schema, Picks → Filter, Fehler-Mapping
- Nicht abgedeckt: `ai-outfit-rec.ts`, `index.ts` als Ganzes

CI (`backend-ci.yml`):
- `validate`: `deno check` + `deno task test` in `backend/supabase/functions`
- `deploy` (Merge auf `main`): `supabase functions deploy` ohne Namen. CLI 3.6.0 deployt jeden Ordner mit `index.ts` + Einträge aus `config.toml`, `tests/` wird übersprungen. `verify_jwt` kommt aus `config.toml`.

Frontend (`frontend/src/app/supabase/services/ai-api/ai-api.service.ts`, Tests in `supabase/tests/ai-api.service.spec.ts`):
- `AiApiService.getOutfitIdea(request)` → `functions.invoke('outfit-api')` → `IdeaFilters`
- Fehler → `OutfitIdeaError` mit `code` (Tabelle oben + `unauthorized` bei 401, `network` ohne Antwort), `missing`, `seasons`. Body aus `response` (`FunctionsHttpError`).
- `appendHistory(history, request, filters)`: Eintrag ohne eigenen Verlauf anhängen, letzte 3 behalten. Verlauf hält der Screen.

Hinweise:
- Enums sind in der Function dupliziert (kein Zugriff auf Frontend-Types). Müssen zu den Migrationen passen.
- Gemeinsame Import-Map für alle Functions: `backend/supabase/functions/deno.json` (`import_map` in `config.toml`). Neue Dependencies dort eintragen, Versionen pinnen, `deno.lock` committen.

## Offen
- Prod: `GOOGLE_GENERATIVE_AI_API_KEY` (optional `MODEL`, `TIMEOUT_MS`) als Supabase-Secret setzen, vor dem ersten Deploy.
- Gemini Free Tier: Nutzungsbedingungen (Datennutzung, EU) vor Release prüfen.
- 502 `ai_failed` nur per Unit-Test geprüft, zur Laufzeit nicht ausgelöst.
- Ideen-Screen auf eigenem `frontend/`-Branch: Chips, Filter an Swiper übergeben, `incomplete_wardrobe` anzeigen, Notfall-Lockerung bei 0 Treffern (Garderobe zwischenzeitlich geändert).
- Mockup zeigt Einteiler neben Ober-/Unterteil → Design an „entweder oder“ anpassen.
- `outfits.season` ist eine einzelne Hauptsaison: Bei mehreren gewählten Saison-Chips muss der Speichern-Dialog (F05) eine davon abfragen bzw. vorbelegen.
- Limit pro User → Backlog.
- AGENTS.md: Scope und F06 nachtragen.
