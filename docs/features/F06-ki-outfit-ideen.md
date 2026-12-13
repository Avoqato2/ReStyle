# F06 KI-Outfit-Ideen · Epic SCRUM-193 · Story SCRUM-194
Braucht F01–F04. User beschreibt Anlass/Saison/Stil, die KI liefert pro Layer einen Filter aus der eigenen Garderobe, der Swiper (F04) zeigt das Ergebnis.

> AGENTS.md führt Outfit-Empfehlungen noch als Out of Scope. Laut Team besprochen, AGENTS.md wird nachgezogen.

## Stories
- Im Reiter „Ideen“ Chips wählen (Anlass, Saison, Stil, eigene über „+ Eigenes“) und optional die Situation als Text beschreiben.
- Pro Layer einen Filtervorschlag sehen und mit „Filter anwenden“ in den Swiper übernehmen.
- Anfrage jederzeit anpassen („Prompt anpassen“), die KI berücksichtigt die letzten Runden.

## Akzeptanz
- [ ] Jeder Vorschlag trifft mind. ein vorhandenes Garment pro vorgeschlagenem Layer
- [ ] Vorschlag = `shoes` + (`full_body` ODER `top` + `bottom`), `outer` optional
- [ ] Garderobe ohne vollständiges Outfit → Fehler `incomplete_wardrobe` ohne KI-Aufruf
- [ ] Nur eingeloggte User, Key nie in der App
- [ ] Chat wird nicht gespeichert

## Design (2026-12-13, `backend/human/feat/SCRUM-194-AI-API`)

Entscheidungen:
- Edge Function `outfit-api`, `verify_jwt = false`, User-JWT in der Function prüfen. Nur Publishable Key reicht nicht.
- Vercel AI SDK (`npm:ai`, `npm:@ai-sdk/google`, `npm:zod`), Modell per Env austauschbar (Prototyp `model.ts`). Supabase-AI-Lib (`Supabase.ai.Session`) scheidet aus: nur Embeddings bzw. selbst gehostete LLMs.
- KI liefert nur JSON, keinen Freitext. Kein Themen-Check, keine Rückfragen. Fremder Freitext wird ignoriert, Vorschlag aus den Chips.
- KI sieht eine Zusammenfassung der Garderobe (nur Enum-Werte, keine Namen/IDs/Notizen/Marken/Fotos) und wählt Zeilen-IDs statt freier Werte.
- Saison-Chips sind hart, Mehrfachauswahl möglich (z. B. Herbst + Winter). Ein Garment zählt, wenn seine `seasons` mind. eine gewählte Saison enthalten (wie `.overlaps()` in F03). Keine Saison gewählt = alle Garments.
- Verlauf kommt vom Client (stateless), begrenzt. Nichts in der DB.
- Kein Limit pro User (Backlog). 429 → Fehler `rate_limited`.
- Gender/Fit-Preferences aus dem Prototyp entfallen (KI wählt nur aus dem eigenen Schrank). Bildanalyse aus dem Prototyp nicht Teil von F06.

Ablauf pro Request:
1. `OPTIONS` → CORS. Sonst nur `POST`.
2. JWT prüfen → 401 `unauthorized`.
3. Body validieren (Zod) → 400 `invalid_input`.
4. Garments des Users laden (`layer, category, colors, seasons`, Client mit User-Header → RLS), nach gewählten Saisons vorfiltern.
5. Vollständigkeit auf der vorgefilterten Menge prüfen (gleiche Regel wie `public.is_complete`) → 422 `incomplete_wardrobe`.
6. Garderobe gruppieren, Antwort-Schema dynamisch bauen, Gemini aufrufen.
7. Picks → `GarmentFilter` pro Layer → 200.

Request (Vorschlag, Limits = eigene Annahme):
```ts
type IdeaRequest = {
  occasions: string[];                   // Chips inkl. eigene, max. 10, je ≤ 30 Zeichen
  seasons: Enums<'garment_season'>[];    // Saison-Chips
  styles: string[];                      // wie occasions
  prompt?: string;                       // ≤ 500 Zeichen
  history?: { request: Omit<IdeaRequest, 'history'>; filters: IdeaFilters }[]; // max. 3, älteste zuerst
};
```
Verlauf enthält aufgelöste Filter, keine Zeilen-IDs (IDs gelten nur für einen Request, Garderobe kann sich ändern).
Verlauf dient zum Verfeinern: die neue Anfrage ändert den letzten Vorschlag (z. B. „wärmer“), kein eigener „andere Idee“-Modus (eigene Annahme, im Mockup nicht vorgesehen).

Prototyp (`ai`, `@ai-sdk/google`, Zod-Schemas `Outfit`/`SlotFilter`, `safeCall`-Fehlertypen) liegt nicht im Repo, nur Referenz für Prompt-Regeln und Fehlerbehandlung. Übernehmen: Enum-Schemas, Kategorie↔Layer-Regel, `full_body` XOR `top`+`bottom`, Fehlerklassifizierung (Schema/429/Timeout). Nicht übernehmen: `reply`/`title`, Themen-Check, Rückfrage, Gender/Fit, Bildanalyse, `node:fs`/Ergebnis-Dateien.

Garderobe an die KI: pro Layer gruppiert nach `category` + exakt gleichem `seasons`-Set, Farben vereinigt, IDs pro Request:
```json
{ "shoes": [
  { "id": "shoes-1", "category": "boots", "seasons": ["winter"], "colors": ["green", "blue", "red"] },
  { "id": "shoes-2", "category": "boots", "seasons": ["autumn", "winter"], "colors": ["black"] }
] }
```

Antwort der KI (Zod, pro Request gebaut):
```ts
type Pick = { id: /* z.enum(IDs dieses Layers) */ string; colors?: Enums<'garment_color'>[] };
type AiAnswer = {
  outer: Pick[] | null;      // optional
  top: Pick[] | null;        // null wenn full_body
  bottom: Pick[] | null;     // null wenn full_body
  full_body: Pick[] | null;  // nur statt top + bottom
  shoes: Pick[];             // Pflicht, min. 1
};
```
- Layer ohne Zeilen: Schema erlaubt nur `null`. Kein `full_body` vorhanden → nur top + bottom wählbar, und umgekehrt.
- 1–3 Picks pro Layer (Auswahl zum Swipen).
- `colors` optional: nur Farben dieser Zeile, fremde verwirft die Function, leer = alle Farben der Zeile.

Antwort an die App (200):
```ts
type IdeaFilters = Record<Enums<'garment_layer'>, GarmentFilter | null>; // GarmentFilter aus garment.service.ts
// Filter = layers [layer], categories/colors = Vereinigung der Picks
// seasons = Vereinigung der Pick-Saisons ∩ gewählte Saisons (ohne Saison-Chips: nur Vereinigung)
```
Schnittmenge ist nie leer, weil jede Zeile nach den gewählten Saisons vorgefiltert ist. Eine Zeile `autumn, winter` bringt bei Auswahl „winter“ keine reinen Herbstteile in den Swiper.
Vereinigung über unabhängige Dimensionen kann breiter treffen als die Einzelzeilen, trifft aber nie 0.

Fehler (`{ error, missing? }`):
| Status | `error` | Wann |
|---|---|---|
| 400 | `invalid_input` | Body ungültig |
| 401 | `unauthorized` | kein/ungültiger User-JWT |
| 422 | `incomplete_wardrobe` | `missing`: `shoes` und/oder `top`/`bottom` (wenn kein `full_body`), plus `seasons` (gewählte Saisons, falls vorgefiltert) |
| 429 | `rate_limited` | Gemini 429, kein Retry |
| 504 | `timeout` | Gemini-Timeout (Vorschlag 30 s), kein Retry |
| 502 | `ai_failed` | Schema-Fehler nach 1 Retry, sonstige KI-Fehler |

Struktur `backend/supabase/functions/outfit-api/` (Vorschlag):
- `index.ts`: HTTP, CORS, Auth, Fehler-Mapping
- `wardrobe.ts`: Laden, Gruppieren, Vollständigkeit
- `schema.ts`: Enums, Request-Schema, dynamisches Antwort-Schema
- `prompt.ts`: System-Prompt, Aufbau aus Chips + Verlauf + Garderobe
- `model.ts`: Provider + Modell aus Env (`GEMINI_API_KEY`, `GEMINI_MODEL`, Default `gemini-3.5-flash-lite` wie im Prototyp)
- `filters.ts`: Picks → `IdeaFilters`
- `*_test.ts`: `deno test` für Gruppieren, Vollständigkeit, Schema, Picks → Filter

Hinweise:
- Enums sind in der Function dupliziert (kein Zugriff auf Frontend-Types). Müssen zu den Migrationen passen.
- Gemeinsame Import-Map für alle Functions: `backend/supabase/functions/deno.json` (`import_map` in `config.toml`). Neue Dependencies dort eintragen.
- npm-Versionen fest pinnen, `deno.lock` committen (Lock-Format zur Edge Runtime prüfen).
- Secrets: lokal `backend/supabase/functions/.env` (gitignored) + `.env.example`, Cloud `supabase secrets set`.
- Frontend später auf eigenem `frontend/`-Branch: Service in `supabase/services/` per `functions.invoke`, Ideen-Screen, Filter an Swiper übergeben, Notfall-Lockerung bei 0 Treffern (Garderobe zwischenzeitlich geändert).

## Offen
- Spike: AI SDK + Zod unter `supabase functions serve` lauffähig?
- `@supabase/server` (`withSupabase`): gibt es einen User-Modus, sonst `auth.getClaims` selbst.
- CI: kein Deploy-Schritt für Functions in `backend-ci.yml`, kein `deno check`/`deno test`. CLI-Version pinnen.
- Gemini Free Tier: Nutzungsbedingungen (Datennutzung, EU) vor Release prüfen.
- Mockup zeigt Einteiler neben Ober-/Unterteil → Design an „entweder oder“ anpassen.
- Limit pro User → Backlog.
- `outfits.season` ist eine einzelne Hauptsaison: Bei mehreren gewählten Saison-Chips muss der Speichern-Dialog (F05) eine davon abfragen bzw. vorbelegen.
- AGENTS.md: Scope und F06 nachtragen.
