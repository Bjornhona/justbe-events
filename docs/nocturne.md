# Nocturne

Branch: `nocturne`. This file is the only plan for this branch. Ignore `docs/nocturne-black.md`.

## Where we are

- [x] Shared button, Tiffany band (T3), sliding phrases (M1)
- [x] N1 Dark colours and section lines
- [x] N2 Font
- [x] Square corners and short menu labels
- [x] Mobile menu
- [ ] **S1 Small polish**
- [ ] N3 Hero entrance and scroll
- [ ] N4 Projects
- [ ] N5 Services
- [ ] N6 Sliding phrases, adjusted to the new look
- [ ] N7 About text

One step at a time: run it, look at it, commit, push, `/clear`.

## Rules for every step

- Do only the step you were asked for. Show the diff and wait for approval before committing.
- After approval, tick the step in the list above and include that in the same commit.
- Keep all texts, Sanity data, the logo, the contact form and the menu as they are.
- Don't change the button's colours, shape, size or hover effect. S1 changes its label only.
- Teal is the main accent. The bronze stays on the process thread only.
- Boxes have square corners. Only the cursor, the hero dot and the B mark are round.
- "Menu style" means `MENU_LABEL_CLASS`: Satoshi, 12px, uppercase, wide spacing.
- Reduce Motion: everything is in its final place, with no movement.
- Without JavaScript, all text and photos are visible.
- Lenis, the cursor ring and all five menu links must still work.
- Check es and en, both themes, at 375, 1024 and 1440. No horizontal scrollbar, no layout shift.

---

## S1 — Small polish

**Glass header.** At the top of the page the header stays transparent over the hero. Once scrolled, it
becomes frosted glass: `--color-paper` at about 75% with a 12px background blur, and a thin
`--color-line` rule below. Put the blur on the header's separate background layer, never on the header
itself, because that breaks the mobile menu. Use a solid background if the browser doesn't support
blur or the visitor asks for reduced transparency. The open mobile menu stays solid.

**Button text.** The hero and form button labels use the menu style, at 13px and weight 500. Keep the
button exactly the same height, with the arrow and light sweep unchanged.

**Footer logo.** The small round B mark looks the same in both themes: `jb-500` background, the B in
`--color-on-brand`. If it is no longer a circle, make it one again.

**Done when:** menu labels pass 4.5:1 while light, dark and teal sections scroll behind the glass, in
both themes (raise the 75% if they don't), and the mobile menu still covers the whole screen when opened mid-page.

---

## N3 — Hero entrance and scroll

Replace the current hero entrance. Don't stack both.

**On load, once, about 1.4s in total:**
- The headline lines rise one after another from behind a mask, straightening from a 2 degree tilt.
- Then the sub-text and the button fade up 16px.

**While scrolling away from the hero:**
- The photo slowly zooms from 1.08 to about 1.15 and moves slower than the page.
- The headline, sub-text and button fade out before they reach the header.

Only `transform` and `opacity` animate. Fade the button through a wrapper, not on the button itself. It
can be clicked for as long as it is visible.

**The sliding phrase** is already in the hero. Keep the order photo, phrase, dark gradient, headline,
and fade the phrase out together with the headline.

**Menu contrast.** The header labels only just pass over the photo (4.86:1 desktop, 4.95:1 mobile).
Darken the top of the gradient slightly so both reach 6:1, also while the photo moves.

**Known bug to fix here.** Without JavaScript the h1 stays at opacity 0, because it is a grandchild of
`[data-reveal]` and the `<noscript>` rule doesn't reach it.

**Done when:** the headline is in the HTML and visible with JavaScript off, the mask cuts off no
accents or descenders, and scrolling back up restores everything.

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

## N6 — Sliding phrases

They already work. Change only this:

- Use `--font-display` in italic, weight 600. Download that weight, so the browser doesn't fake it.
- Check that the hero phrase is subtle but visible, and that the headline is still the easiest thing
  to read.
- Check that the phrase behind the process section doesn't make the steps harder to read.

---

## N7 — About text

Run M2 from `docs/brand-motion.md`.

---

## In Sanity

Now, in the Studio on `localhost:3000/studio`, once each field exists. These don't show on the live
site:

- After N5: the three pillar photos, only ones Barbara has permission to use.
- After N6: Frase en movimiento 1 and 2, texts in `docs/brand-motion.md`.

Only after merging into `main`, because these change the live site:

| Field | ES | EN |
| --- | --- | --- |
| Claim | `Los sueños no tienen *límites*.` | `Dreams have no *limits*.` |
| Filosofía | `Una nueva energía. *Infinitas* posibilidades.` | `A new energy. *Endless* possibilities.` |
| Franja de marca | `Tú imaginas. Nosotros lo hacemos *realidad*.` | `You imagine it. We make it *real*.` |
