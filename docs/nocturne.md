# Nocturne

Branch: `nocturne`. This file is the only plan for this branch. Ignore `docs/nocturne-black.md`.

## Where we are

- [x] Shared button, Tiffany band (T3)
- [x] N1 Dark colours and section lines
- [x] N2 Font
- [x] Square corners and short menu labels
- [x] Mobile menu
- [x] S1 Small polish
- [x] N3 Hero: entrance, parallax and cursor tilt
- [x] N3b Hero: layout, lighter type and opening
- [x] C1 Hero contrast
- [x] D1 Darker background and the hero dot
- [x] D2 Tidy up Sanity
- [x] B1 Moving band under the hero
- [x] D3 Opening sentences
- [x] N4 Projects
- [x] N5 Services
- [x] N6 About motion

One step at a time: run it, look at it, commit, push, `/clear`.

## Rules for every step

- Do only the step you were asked for. Show the diff and wait for approval before committing.
- After approval, tick the step in the list above and include that in the same commit.
- Unless the step says otherwise, keep all texts, Sanity data, the logo, the contact form and the menu as they are.
- Unless the step says otherwise, don't change the button's colours, label style, shape, size or hover effect.
- Teal is the main accent. The bronze stays on the process thread only.
- Boxes have square corners. Only the cursor, the hero dot and the B mark are round.
- "Menu style" means `MENU_LABEL_CLASS`: Satoshi, 12px, uppercase, wide spacing.
- Reduce Motion: everything is in its final place, with no movement.
- Without JavaScript, all text and photos are visible.
- The small section titles keep their size and style.
- Lenis, the cursor ring and all five menu links must still work.
- Check es and en, both themes, at 375, 1024 and 1440. No horizontal scrollbar, no layout shift.

---

## D1 — Darker background and the hero dot

**Dark theme.** Closer to the original design: almost black, with a hint of green.

| Token | Value |
| --- | --- |
| `--color-paper` | `#07100f` |
| `--color-paper-alt` | `#0b1817` |
| `--color-line` | `#1c302e` |

- The hero photo has ONE flat layer over it and nothing else: neutral near-black `#0a0c0e`, at 50% by
  default. No gradients. The photo keeps its own colours and the people stay clearly visible.
- The contrast comes from the text colour, not from the photo. Over the photo only, the italic headline
  line is `#5fd3cb` and the small label is `#c9f3ef` — the lightest tints allowed, and what the current
  photo needs. The button, the dot and every other blue stay jb-500.
- Sanity, next to the hero photo: "Oscurecer la foto", with Normal (50%), Más (60%) and Mucho (70%).
  Default Normal, also when empty. Description: "Si el texto o el menú no se leen bien sobre una foto
  clara, elige Más o Mucho."
- Bars: label, intro and menu 4.5:1; headline 3:1. With Mucho everything passes even on a pure white
  photo. With the current photo at Normal, two cells miss on desktop — the label at 1440 and 1024
  (3.45:1) and the intro at 1024 on the dark theme (4.21:1), all under the lit doorway in the middle of
  the frame. Más clears both. Darkening the photo further is not the answer; the Studio field is.
- The two backgrounds are now very close, on purpose. The thin lines separate the sections. Form fields
  still need a clearly visible border.
- The light theme and all blues stay as they are.

**Hero dot.** The dot replaces the final full stop of the headline, so never show both. It never starts
a line of its own: keep it together with the last word at every width.

**Done when:** all text passes 4.5:1, and the headline and dot look right at 320, 375, 768 and 1440 in
es and en.

---

## D2 — Tidy up Sanity

Barbara and Asa must be able to find a text by looking at the page. Reorganise `siteSettings` only.
**Don't rename, move or delete any stored data**, because the live site uses the same data.

- One group per part of the page, in page order: 1 Cabecera, 2 Texto en movimiento, 3 Quiénes somos,
  4 Servicios, 5 Cómo trabajamos, 6 Proyectos, 7 Franja azul, 8 Contacto, 9 Datos legales,
  10 Google y ajustes. Leave out groups with no fields.
- Remove the default "all fields" view, or put it last, so the Studio opens on Cabecera.
- Every field title says what it is, in plain Spanish, and its description says where on the page it
  appears. Say where asterisks can be used and what they do.
- Old texts that this branch no longer shows (Claim, Entradilla and any others) go in a last group,
  "Web antigua, no tocar". The live site still needs them until this branch is merged. Check first
  whether they are also used elsewhere, for example for Google.
- List the fields that nothing uses on this branch or on `main`, but don't delete them.

**Done when:** each visible text on the page can be traced to one field, and you show that list.

---

## B1 — Moving band under the hero

Replaces the Filosofía section, in the same place, directly below the hero.

- One line of large text moving from right to left without stopping, about 60px per second, with no
  visible seam.
- Display font in italic, about 80px on desktop and 40px on mobile, `--color-ink` at 75%. Between the
  phrases, a small four-pointed star in teal, drawn as SVG.
- About 200px high on desktop and 110px on mobile, on `--color-paper`, with a thin `--color-line` rule
  below.
- The words come from Sanity: a new optional `localeString` `marqueePhrase` (title "Palabras en
  movimiento", description "Palabras separadas por comas. Pasan por la pantalla debajo de la
  cabecera.", in the group Texto en movimiento), split on the commas. Only if that field is empty,
  `philosophy` is used instead, split into sentences, without the final full stops. `philosophy` is
  filed under "Web antigua, no tocar", because the live site still shows it; its stored data does not
  change. Starred words are teal. If both fields are empty, the band isn't rendered.
- It pauses while it is off screen. No pause on hover — the band is not interactive.
- Screen readers get the text once, as a normal paragraph. The moving copy is `aria-hidden`.
- Reduce Motion: the text stands still.

There is no moving text component in the project yet, so build one. Delete the old Filosofía component if nothing
else uses it, and check that the section backgrounds below still alternate.

**Done when:** it runs smoothly on a phone, and no letters are cut off at the top or bottom.

---

## D3 — Opening sentences

The small section titles stay exactly as they are. As in the original design, a large sentence follows
them, and the section content comes below it.

- Display font, weight 400, about 60px on desktop and 36px on mobile, `--color-ink`, at most three
  lines. Starred words in teal italic.
- On desktop the small title sits on the left and the sentence starts about a quarter of the content
  width in, on the same line. On mobile the sentence sits below the small title.
- The small title stays the `h2`. The sentence is a paragraph.
- Four optional `localeString` fields, each in its own Sanity group. An empty field shows nothing, and
  the section looks as it does today.
- Contact already has its large title. Leave it, and Barbara's section, as they are.

**Done when:** the menu links and the process thread still work, with and without the sentences.

---

## N4 — Projects

**Layout, desktop:** two columns, laid out like a magazine. Photos have different widths and heights,
the right column starts lower, and there is plenty of space between projects. On mobile, one column.

**Under each photo:** a small teal number in italic (I, II, III, IV), the project name in the display
font at about 30px, the city and year in the menu style, then the existing text.

**As each photo enters the screen, once, about 1.2s:** it uncovers from bottom to top while the image
settles from scale 1.25 to 1.

**On hover:** the photo zooms to 1.04 over 1.4s and the name turns teal. The cards are not links, so
no cursor ring and no pointer.

**Done when:** it works with three, four and six projects, and every photo is reliably visible after
its entrance, including after a fast scroll and after using the menu link.

---

## N5 — Services

The band is two blocks now: the list carries the weight, the pillars go quiet underneath it.

**1 · The list.** A new array in `siteSettings`, tab "4 · Servicios": "Tipos de evento", with a name
and a short description per item, in ES and EN. Shown as full-width rows with a thin line between
them — small teal number on the left, large name in the display font (about 72px desktop, 36px
mobile), description on the right. On mobile the description goes below the name.

**Hover, desktop only, about 700ms:** the name moves 16px to the right, turns italic and turns teal.
Nothing else moves. No images, no icons, no cursor ring.

**2 · The quieter block, below the rows.** One intro text from a new `localeText` field "Qué incluye",
then Imagine, Build and Live as three small columns with the existing services from Sanity. Column
titles about 24px, services in normal small text. No hover effect.

**3 ·** If the list is empty, show only the block from point 2.

This replaced an earlier N5 that turned the three pillars themselves into the big rows and added a
photograph per pillar, fading in under the pointer. The photo and its three `siteSettings` image
fields are dropped — they were never built, and the weight they would have decorated has moved to
the list.

**Done when:** all services are visible without hovering, and nothing shifts when a name turns
italic.

---

## N6 — About motion

Motion for the About section, in the same style as the hero. This replaces the old N6, which sent
you to M2 in `docs/brand-motion.md`; ignore that file for this branch — B1 replaced M1 and this
replaces M2.

- **The opening sentence rises line by line from behind a mask**, once, when it enters the screen.
  The hero's easing, about 0.9s per line. Not only here: this is how the opening sentence of *every*
  section arrives, so D3's four sentences all get it.
- **The first paragraph starts muted and lights up word by word while the visitor scrolls**, finished
  by the time it reaches the middle of the screen. The other paragraphs fade in as today.
- **The photo uncovers from bottom to top** in about 1.2s, while the image settles from scale 1.25 to
  1. After that it drifts slightly slower than the page inside its frame.

Reduce Motion and no JavaScript: everything visible and still. The text stays selectable.

**Done when:** the sentence re-breaks correctly at every width, the muted words still pass 4.5:1 if
the visitor stops scrolling, and the photo never shows the band through a gap as it drifts.

---

## In Sanity

Now, in the Studio on `localhost:3000/studio`, once each field exists. These don't show on the live
site:

After N3b:

| Field | ES | EN |
| --- | --- | --- |
| Cabecera: línea superior | `Eventos corporativos, de marca y privados — Barcelona` | `Corporate, brand and private events — Barcelona` |
| Cabecera: titular | `Los sueños *no tienen límites.* We make it happen.` | `Dreams *have no limits.* We make it happen.` |
| Cabecera: texto inferior | `Convertimos ideas en experiencias reales, desde celebraciones íntimas hasta grandes producciones.` | `We turn ideas into real experiences, from intimate celebrations to large productions.` |

- After B1, Palabras en movimiento. The field is a comma-separated list now, so the two sentences
  below no longer fit it and need rewriting as a list of words — Barbara's to choose. Until they are
  in, the band borrows Filosofía, so it is not blank in the meantime.
  - ES, was: `No es cuestión de si se puede. Es cuestión de cómo lo hacemos.`
  - EN, was: `It is not a question of whether it can be done. It is a question of how we do it.`

After D3, the opening sentences, all from Barbara's document:

| Section | ES | EN |
| --- | --- | --- |
| Quiénes somos | `Cada idea merece *hacerse realidad*.` | `Every idea deserves to *become real*.` |
| Servicios | `No importa lo que imagines. Nosotros encontramos *el cómo*.` | `Whatever you imagine, we'll find *the how*.` |
| Cómo trabajamos | `Escuchamos, imaginamos, creamos y *cuidamos cada detalle*.` | `We listen, imagine, create and *care for every detail*.` |
| Proyectos | `Cada evento es una oportunidad para crear algo *extraordinario*.` | `Every event is a chance to create something *extraordinary*.` |

Only after merging into `main`, because these change the live site:

| Field | ES | EN |
| --- | --- | --- |
| Filosofía | `Una nueva energía. *Infinitas* posibilidades.` | `A new energy. *Endless* possibilities.` |
