# Nocturne

Branch: `nocturne`. This file is the only plan for this branch. Ignore `docs/nocturne-black.md`.

## Where we are

- [x] Shared button, Tiffany band (T3)
- [ ] Sliding phrases (M1): check that they are on this branch
- [x] N1 Dark colours and section lines
- [x] N2 Font
- [x] Square corners and short menu labels
- [x] Mobile menu
- [x] S1 Small polish
- [x] N3 Hero: entrance, parallax and cursor tilt
- [ ] **N3b Hero: layout, lighter type and opening**
- [ ] C1 Barbara's Tiffany blue
- [ ] B1 Moving band under the hero
- [ ] N4 Projects
- [ ] N5 Services
- [ ] N6 Sliding phrase behind the process
- [ ] N7 About text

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
- Lenis, the cursor ring and all five menu links must still work.
- Check es and en, both themes, at 375, 1024 and 1440. No horizontal scrollbar, no layout shift.

---

## N3 — Hero: entrance, parallax and cursor tilt

If parts of this already exist, adjust them to these values. Don't stack two effects of the same kind.

**1. Entrance, once per page load**
- Each headline line rises from fully below its own mask while straightening from a 2 degree tilt.
  About 1.1s per line, 0.12s between lines, easing `cubic-bezier(.16, 1, .3, 1)`.
- Then the sub-text and button fade in and rise 16px.
- The first line starts within 0.2s of the page appearing. No loading screen.

**2. Parallax, linked to the scroll through the hero's own height**
- Photo: moves down from 0 to 22% of its height and zooms from 1.08 to 1.22, so it moves slower than
  the page. It must always cover the hero, with no edge showing.
- Headline, sub-text and button: opacity from 1 to 0 over the first 70% of that scroll.

**3. Cursor tilt, desktop only**
- The hero has a perspective of 1200px. The whole text block tilts towards the cursor on both axes, at
  most 2.5 degrees each way, through a spring (stiffness 60, damping 20), so it glides slowly.
- It returns to flat when the cursor leaves the hero. The photo doesn't tilt.
- Not on touch devices, and not under Reduce Motion.
- Put the tilt on a wrapper. The code that measures the headline's line breaks must not be affected by
  it.

**4. Remove the sliding phrase from the hero.** It moves to the band in B1. Keep its Sanity field
(`marqueePhrase`) and keep the phrase behind the process section.

**5. Fix two known issues**
- The header labels only just pass over the photo (4.86:1 desktop, 4.95:1 mobile). Darken the top of
  the gradient slightly so both reach 6:1, also while the photo moves.
- Without JavaScript the h1 stays at opacity 0, because it is a grandchild of `[data-reveal]` and the
  `<noscript>` rule doesn't reach it.

Only `transform` and `opacity` animate. Fade and tilt the button through a wrapper, never on the button
itself.

**Done when:** the headline is visible with JavaScript off, the masks cut off no accents or
descenders, the button is easy to click while tilted, and scrolling back up restores everything.

---

## N3b — Hero: layout, lighter type and opening

N3 has the movement. This step gives it the same amount of text and the same opening as the design it
is based on. If `docs/reference/` contains the original hero code, follow its layout and timing, but
write it with our own components, tokens and Sanity fields. Don't add packages or paste it in.

**1. Three new optional fields on `siteSettings`,** all `localeString`, in the `brand` group. If one is
empty, use the old field, so the live site isn't affected:

| Field | Title in Studio | If empty |
| --- | --- | --- |
| `heroLabel` | Cabecera: línea superior | not shown |
| `heroHeadline` | Cabecera: titular | `tagline` |
| `heroIntro` | Cabecera: texto inferior | `heroLead` |

**2. Layout, from top to bottom, placed at the bottom of the hero**
- The label: Satoshi 400, 11px, uppercase, letter spacing 0.32em, teal.
- The headline, in three staggered lines. The part between asterisks gets its own line, in teal
  italic, and on desktop it starts about 8% of the screen width further in. The lines before and after
  it start at the left edge, exactly under each other:

  ```
  Los sueños
        no tienen límites.      <- teal italic, indented
  We make it happen.
  ```

  On mobile there is no indent. If a line is too long there, it wraps normally.
- A thin line across the full content width, white at 15%.
- Below the line, clearly smaller: the intro text on the left, Satoshi 300, 14px, line height 20px, at
  most 24rem wide, white at 85%. The button on the right. On mobile, stacked.
- Headline size about `clamp(2.4rem, 9vw, 8.5rem)`, line height about 0.95, smaller on low screens.
  Everything must fit without scrolling at 1440 x 800, 1024 x 768 and 375 x 667.
- Keep the round dot at the end of the headline.

**Lighter type, whole page**
- Bodoni Moda has no weight below 400. It gets its fine, light look at large sizes from its optical
  size axis. Check that the font is loaded with it (`axes: ['opsz']` with the variable weight) and that
  `font-optical-sizing` is `auto`. Without it, large titles look too heavy.
- All titles use weight 400. No bold or semibold on the display font.
- Running text of 16px and larger uses Satoshi 300, if that file is in the project. Smaller text,
  labels, form fields and the button keep their weight. All text must still pass 4.5:1.

**3. Opening, once per visit**
- A `--color-paper` curtain with the logo in the middle covers the page and slides up, starting after
  0.4s and taking 0.9s. The headline lines start rising while it is still moving.
- Only on the first page of a visit (`sessionStorage`). Later pages and reloads skip it.
- It never blocks clicks, and it is not in the server HTML, so without JavaScript there is no curtain.
  Skip it under Reduce Motion.
- Then: label, headline lines, line and intro text, button.

**4. Cursor tilt:** raise the maximum from 2.5 to 3.5 degrees. The tilting block is as wide as the
page content, so its left and right edges visibly move.

**Done when:** at 1440px the left edge of the headline moves at least 20px in total when the cursor goes
from one side of the hero to the other.

---

## C1 — Barbara's Tiffany blue

Use the exact blue from Barbara's brand document: `#a8e8e2`.

- `--color-jb-500` changes from `#0fb5ae` to `#a8e8e2`, and `--color-jb-400` to `#c9f3ef`. Everything
  that uses them follows: button, teal band, logo marks, hero accents and all teal text in the dark
  theme.
- The button's light sweep must still be visible on the paler blue. Make the sweep closer to white.
  Nothing else about the button changes.
- `jb-600` and `jb-700` stay as they are, because the light theme needs them for text.
- In the light theme this blue is too pale for thin shapes on a light background. There, the cursor dot
  and ring, thin lines, small numbers and icons use `jb-600` or `jb-700`. Filled areas such as the
  button, the teal band and the round logo mark use `jb-500`.
- Any logo file with the old colour inside must match.

**Done when:** text passes 4.5:1 and thin teal shapes pass 3:1 in both themes, and no old `#0fb5ae` is
left in the code.

---

## B1 — Moving band under the hero

Replaces the Filosofía section, in the same place, directly below the hero.

- One line of large text moving from right to left without stopping, about 60px per second, with no
  visible seam.
- Display font in italic, about 80px on desktop and 40px on mobile, `--color-ink` at 75%. Between the
  phrases, a small four-pointed star in teal, drawn as SVG.
- About 200px high on desktop and 110px on mobile, on `--color-paper`, with a thin `--color-line` rule
  below.
- The text comes from Sanity: `philosophy`, then `marqueePhrase`, split into sentences, without the
  final full stops. Starred words are teal. If both fields are empty, the band isn't rendered.
- It pauses while the cursor is over it and while it is off screen.
- Screen readers get the text once, as a normal paragraph. The moving copy is `aria-hidden`.
- Reduce Motion: the text stands still.

Reuse the existing sliding phrase component if it fits. Delete the old Filosofía component if nothing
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

## N6 — Sliding phrase behind the process

It already works. Set it in `--font-display`, italic, weight 600. Download that weight, so the browser
doesn't fake it. Check that the steps are still easy to read on top of it.

---

## N7 — About text

Run M2 from `docs/brand-motion.md`.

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
- After B1: check that Frase en movimiento 1 and 2 are filled in. Texts in `docs/brand-motion.md`.

Only after merging into `main`, because these change the live site:

| Field | ES | EN |
| --- | --- | --- |
| Filosofía | `Una nueva energía. *Infinitas* posibilidades.` | `A new energy. *Endless* possibilities.` |
| Franja de marca | `Tú imaginas. Nosotros lo hacemos *realidad*.` | `You imagine it. We make it *real*.` |
