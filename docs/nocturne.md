# Nocturne

Branch: `nocturne`, created from `main` after the shared button and T3 are merged.

Run N1 to N7 in order. One prompt, one diff, one commit, then `/clear`.

## Rules for every step

- Keep all texts, Sanity data, the logo, the contact form and the menu as they are.
- Teal is the main accent wherever the reference design uses gold. The bronze stays on the process
  thread only.
- Reduce Motion: everything is in its final place, with no movement.
- Without JavaScript, all text and photos are visible.
- Lenis, the cursor ring and all five menu links must still work.
- Check es and en, both themes, at 375, 1024 and 1440. No horizontal scrollbar, no layout shift.
- Show the diff before committing.

---

## N1 — Dark colours

In `.dark`, keep the green and make it deeper:

| Token | Value |
| --- | --- |
| `--color-paper` | `#071c1b` |
| `--color-paper-alt` | `#0e2f2c` |
| `--color-ink` | `#edeae2` |
| `--color-ink-body` | `#c7d2d0` |
| `--color-ink-muted` | `#8da09d` |
| `--color-line` | `#1f4541` |
| `--color-ink-deep` | `#edeae2` |

Add a 1px `--color-line` rule between neighbouring sections in both themes, except next to the phrase
band and the teal band. Leave the light theme's colours as they are. Look for hardcoded colours
that don't follow the tokens.

**Done when:** all text passes 4.5:1, neighbouring sections are easy to tell apart, and the form, its
error messages, the open mobile menu and the footer are all readable.

---

## N2 — Font

Replace Clash Display with **Bodoni Moda**, normal and italic, through `next/font/google` so it is
self-hosted. Point `--font-display` at it. Remove the Clash files if nothing uses them.

- Weight 400. Letter spacing -0.03em in the hero, -0.02em in titles. Line height about 1.
- Use it at 28px and above only. Anything smaller that uses the display font today, such as the
  process step titles, changes to Satoshi 500.
- Satoshi stays for everything else.
- `withAccent()` also sets the starred word in italic. It must work in the hero, the phrase band and
  the teal band.
- Accent colour: `jb-500` over the hero photo, inherited on the teal band, and `jb-700` elsewhere,
  which `.dark` already maps to a lighter teal. On the phrase band, use a teal that passes 3:1 on its
  background in both themes.

**Done when:** line breaks look right in both languages, accents (í, ú, ñ) aren't cut off, and a phrase
without asterisks looks normal, with no asterisk ever printed on the page.

---

## N3 — Hero entrance and scroll

Replace the current hero entrance. Don't stack both.

**On load, once, about 1.4s in total:**
- The headline lines rise one after another from behind a mask, straightening from a 2 degree tilt.
- Then the sub-text and the button fade up 16px.

**While scrolling away from the hero:**
- The photo slowly zooms from 1.08 to about 1.15 and moves slower than the page.
- The headline, sub-text and button fade out before they reach the header.

Only `transform` and `opacity` animate. The button can be clicked for as long as it is visible.

**Done when:** the headline is in the HTML, the mask cuts off no accents or descenders, and scrolling
back up restores everything.

---

## N4 — Projects

**Layout, desktop:** two columns, laid out like a magazine. Photos have different widths and heights,
the right column starts lower, and there is plenty of space between projects. On mobile, one column.

**Under each photo:** a small teal number in italic (I, II, III, IV), the project name in the display
font at about 30px, the city and year in small spaced capitals, then the existing text.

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

Run M1 from `docs/brand-motion.md`, with these changes:

- Use `--font-display` in italic, weight 600, not Clash Display. Bodoni's thin lines disappear at 400.
- In the hero, the order is photo, phrase, dark gradient, headline. The phrase must work together with
  the photo movement from N3 and fade out with the headline.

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
