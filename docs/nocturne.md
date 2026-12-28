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
- [ ] **C1 Hero contrast**
- [ ] B1 Moving band under the hero
- [ ] N4 Projects
- [ ] N5 Services
- [ ] N6 About text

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

## C1 — Hero contrast

The Tiffany blue stays `#0fb5ae` everywhere. Don't change the button, the blue band, the logo or any
colour token that already exists.

Fix only the hero text over the photo:

- **Small label:** use a lighter tint of the same blue, `#a8e8e2`, for this label only.
- **Headline:** the italic line stays `jb-500`. Darken the whole photo evenly, a little at a time and at
  most 50%, until every line of the headline is easy to read. Don't put a box behind the text.
- Stop as soon as the numbers below are met, so the photo stays as bright as possible.

**Done when:** over the current photo the label passes 4.5:1, the headline 3:1 and the menu labels
4.5:1, in both themes, at 375, 1024 and 1440, also while the photo moves.

---

## B1 — Moving band under the hero

Replaces the Filosofía section, in the same place, directly below the hero.

- One line of large text moving from right to left without stopping, about 60px per second, with no
  visible seam.
- Display font in italic, about 80px on desktop and 40px on mobile, `--color-ink` at 75%. Between the
  phrases, a small four-pointed star in teal, drawn as SVG.
- About 200px high on desktop and 110px on mobile, on `--color-paper`, with a thin `--color-line` rule
  below.
- The text comes from Sanity: `philosophy`, then a new optional `localeString`
  `marqueePhrase` (title "Frase en movimiento"), split into sentences, without the
  final full stops. Starred words are teal. If both fields are empty, the band isn't rendered.
- It pauses while the cursor is over it and while it is off screen.
- Screen readers get the text once, as a normal paragraph. The moving copy is `aria-hidden`.
- Reduce Motion: the text stands still.

There is no moving text component in the project yet, so build one. Delete the old Filosofía component if nothing
else uses it, and check that the section backgrounds below still alternate.

**Done when:** it runs smoothly on a phone, and no letters are cut off at the top or bottom.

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

Turn Imagine, Build and Live into three full-width rows with a line between them:

- Left: a small teal number, 01 to 03.
- Middle: the pillar name in the display font, about 72px on desktop and 40px on mobile, in
  `--color-ink`. The services sit underneath in Satoshi.
- Right: the pillar's existing description.

**On hover, desktop only, about 700ms:** the name moves 16px to the right, turns italic and turns
teal. The italic must not move anything else.

**Photo on hover:** add three optional images to `siteSettings`: "Foto de Imagine", "Foto de Build"
and "Foto de Live". If one is set, a small upright photo of about 220 x 280px fades in between the
name and the description and drifts slightly with the pointer. It must never cover any text. Without
a photo, only the name reacts.

On mobile: rows only, no hover effect and no photo.

**Done when:** all services are visible without hovering, and nothing shifts when a name turns italic.

---

## N6 — About text

Run M2 from `docs/brand-motion.md`. Ignore M1 in that file; B1 replaced it.

---

## In Sanity

Now, in the Studio on `localhost:3000/studio`, once each field exists. These don't show on the live
site:

After N3b:

| Field | ES | EN |
| --- | --- | --- |
| Cabecera: línea superior | `Eventos corporativos, de marca y privados — Barcelona` | `Corporate, brand and private events — Barcelona` |
| Cabecera: titular | `Los sueños *no tienen límites.* We make it happen.` | `Dreams *have no limits.* We make it happen.` |
| Cabecera: texto inferior | `Convertimos ideas en experiencias reales.` | `We turn ideas into real experiences.` |

- After N5: the three pillar photos, only ones Barbara has permission to use.
- After B1, Frase en movimiento:
  - ES: `No es cuestión de si se puede. Es cuestión de cómo lo hacemos.`
  - EN: `It is not a question of whether it can be done. It is a question of how we do it.`

Only after merging into `main`, because these change the live site:

| Field | ES | EN |
| --- | --- | --- |
| Filosofía | `Una nueva energía. *Infinitas* posibilidades.` | `A new energy. *Endless* possibilities.` |
| Franja de marca | `Tú imaginas. Nosotros lo hacemos *realidad*.` | `You imagine it. We make it *real*.` |
