# F04 Outfit-Swiper · SCRUM-44 · MVP
Braucht F01 + F02. Basis für F05. User kombiniert Outfits über übereinanderliegende horizontale Karussells, jede Ebene unabhängig swipebar.

## Stories
- Oberteile, Hosen, Schuhe getrennt durchswipen.
- Eine Ebene fixieren, während die anderen weiterlaufen.
- Aktuelle Kombination direkt speichern.

## Akzeptanz
- [ ] Ebenen Jacke (`outer`, optional), Top/Kleid (`top`/`full_body`), Bottom, Schuhe
- [ ] Jede Ebene zeigt nur Garments mit passendem `layer`
- [ ] Ebenen unabhängig swipebar
- [ ] Ebene fixieren (Lock) – später, nicht in SCRUM-52
- [ ] Button „Speichern“ → F05
- [ ] Leere Ebene: Hinweis + Teil hinzufügen

## Technik
- Liest `garments` nach `layer`. F03-Filter optional anwendbar.
- Bilder lazy laden, Signed URLs cachen.
- Auswahl lokal halten, erst bei „Speichern“ in die DB (`save_outfit`).
- Lib: Swiper.js (Swiper Element), siehe Design unten.
- DB-Konzept (Kommentar in `20261021120000_mvp_schema.sql`): `outer` als Chip „+ Jacke“ über Top. Ersetzt durch geteiltes Bild Jacke|Top (Design unten). `full_body` ersetzt top + bottom.

## Offen
- Shuffle-Button.

## Design 2026-12-15 · `frontend/claude/feat/SCRUM-52-styling-bereich`

Figma: [Styling-Screen](https://www.figma.com/design/nc8gZSTJKSS08Z5O6joX3l/Digital-Wardrobe---UI-Design.?node-id=1628-101240)

### Ziel
- Styling-Tab (`pages/styling/`): User stellt aus eigenen Garments einen Look zusammen, ein Teil pro Ebene, unabhängig swipebar.
- Look wirkt wie ein angezogenes Outfit (Freisteller übereinander), nicht wie Kachelreihen.

### Nicht-Ziele (dieses Ticket)
- Lock einzelner Ebenen (später eigenes Feature).
- Filter-Button + F03-Filter im Swiper.
- Speichern, „Look übernehmen“-Aktion, Outfit-Detailseite (Name, Saison …) → später/F05.
- Shuffle.

### Aufbau (nach Figma)
```
 <      ReStyle        (A)
 Überschrift je Modus
 [Nachbar]  [Jacke|Top]  [Nachbar]   ┌─────┐
            [ Bottom  ]              │🧥+👟│  Toggle
 [Nachbar]  [ Schuhe  ]  [Nachbar]   │👕+👖│
       ( LOOK ÜBERNEHMEN )  (disabled)└─────┘
```
- Ebenen von oben: Jacke (`outer`) + Top (`top`/`full_body`) an derselben Stelle, darunter Bottom, darunter Schuhe.
- Jacke auf linke Hälfte zugeschnitten, liegt über dem Top; Top rechts sichtbar.
- Toggle: senkrechter Pill-Schalter rechts, zwei Icon-Optionen (Icons aus Figma). Start in Modus 2:
  - Modus 1 „Jacke + Schuhe“: `outer` und `shoes` swipebar, Top/Bottom fix.
  - Modus 2 „Top + Bottom“: `top` (inkl. Kleider) und `bottom` swipebar, Jacke/Schuhe fix.
  - Grund: Jacke und Top liegen im selben Bereich, gleichzeitig swipebar würden sie sich stören.
- Nur aktive Ebenen zeigen Nachbar-Teile angeschnitten am Rand; rechter Rand mit Verlauf ausgeblendet.
- Überschrift je Modus: Modus 1 „Runde deinen Look mit einer Jacke und Schuhen ab.“ (Figma), Modus 2 Text offen (Vorschlag: „Kombiniere Oberteil und Hose.“).
- „LOOK ÜBERNEHMEN“: sichtbar, deaktiviert. Führt später zur Outfit-Detailseite.

### Regeln
- Jede Ebene zeigt nur Garments mit passendem `layer`.
- Jacke optional: erste Slide „ohne Jacke“.
- Kleider (`full_body`) im Top-Swiper hinter den Tops. Kleid gewählt → Bottom-Ebene ausgeblendet, Kleid reicht nach unten. Zurück auf Top → Bottom wieder da.
- Leere Ebene: Hinweis + Button „Teil hinzufügen“ → `/add-garment`.
- Auswahl nur lokal, keine DB-Schreibzugriffe.
- Startauswahl (Builder-Entscheidung): je Ebene erstes Teil, Jacke = „ohne Jacke“.
- Moduswechsel (Builder-Entscheidung): fixe Ebenen behalten ihre Auswahl.
- Nach Rückkehr von `/add-garment` (Builder-Entscheidung): Garments neu laden (`ionViewWillEnter`).

### Ansätze
- **Gewählt: Swiper Element** (`swiper/element`, `<swiper-container>`, `CUSTOM_ELEMENTS_SCHEMA`). Von Ionic empfohlener Ersatz für `ion-slides`, Konfiguration im Template, wenig Code. Nachteil: Optionen untypisiert, Element in Vitest mocken.
- Swiper Core (`new Swiper(el)` per `viewChild`): typisiert, aber Lifecycle/`update()` für 4 Instanzen selbst verwalten.
- Verworfen: eigene Gesten (`GestureController`) – mehr Aufwand, Swiper gewünscht. Ein Swiper mit ganzen Outfits – Ebenen nicht unabhängig.

### Technik
- Neue Dependency: `swiper` (freigegeben 2026-12-15).
- 4 Ebenen statt der 3 aus Confluence: entschieden 2026-12-15 (AGENTS.md „Offen“ bereinigt).
- Ein Swiper pro Ebene (`outer`, `top`+`full_body`, `bottom`, `shoes`), übereinander positioniert. Toggle schaltet `allowTouchMove` und Nachbar-Sichtbarkeit pro Ebene.
- Daten: `GarmentService.getAll()` einmal laden, nach `layer` gruppieren; Bilder per `getImageUrls()` (Signed URLs, gesammelt).
- Auswahl-/Modus-Logik als reine Funktionen bzw. eigener Service, Unit-Tests (Vitest); Seite nur Darstellung.
