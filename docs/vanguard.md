# Vanguard

Branch: `vanguard`, created from `nocturne` once N1 to N7 are committed. It keeps Nocturne's dark
colours, services rows, sliding phrases and About text, and changes the font, the hero and the
projects.

Run VG1 to VG4 in order. One prompt, one diff, one commit, then `/clear`.

The "Rules for every step" in `docs/nocturne.md` apply here too.

---

## VG1 — Font

Replace Bodoni Moda with **Syne** through `next/font/google`, so it is self-hosted. Point
`--font-display` at it. Remove Bodoni if nothing uses it.

- Hero, section titles, phrase band and teal band: weight 800, uppercase, letter spacing -0.04em,
  line height about 1.
- Project names: weight 700, uppercase, about 24px, letter spacing -0.02em.
- Satoshi stays for everything else. Don't change the logo.
- Syne has no italic. Remove italics everywhere the display font is used, including the starred words,
  project numbers, service names on hover and sliding phrases, so the browser never fakes one.
- Uppercase through CSS only. The texts in Sanity and the message files stay as they are.

Syne is very wide. Reduce the sizes until the longest Spanish words (POSIBILIDADES, TRABAJAMOS,
PROYECTOS) fit on one line at 375px. Never break a word.

**Done when:** accents on capitals (Í, É, Ñ) aren't cut off, and nothing overflows at 320px.

---

## VG2 — Hero

**The starred word** is drawn as letters with a teal outline of about 1.5px and no fill, in the hero
and on the phrase band. On the teal band the outline uses `--color-on-brand`. Without asterisks,
nothing changes. It must stay readable over the photo at 375px; if it doesn't, use solid teal there.

**The photo on load:** it opens from a slightly inset crop to full size while settling from scale 1.06
to 1, together with the headline from N3.

**While scrolling:** the photo moves slower than the page, without Nocturne's slow zoom.

**The sliding phrase:** Syne 800 as thin white outlined letters, so it doesn't compete with the
headline.

---

## VG3 — Projects

Replace the magazine layout and its bottom-to-top reveal.

**Desktop:** the section stays in place while the cards slide left as the visitor scrolls down, then
the page continues. The section title stays visible on the left. Cards have different sizes and sit
at different heights.

**On each card:** a small teal number in the photo's top left corner (01, 02), the name, the city and
year, then the existing text.

**Photos** settle from scale 1.08 to 1 as they enter and zoom to 1.05 on hover.

**On mobile, on short screens and under Reduce Motion:** a normal vertical list.

**Done when:** all text can be read at 1024 x 768, the last card is fully visible before the page moves
on, keyboard users can reach everything, and the menu links to the sections below still land
correctly.

---

## VG4 — Services

Keep the three rows from Nocturne and change the hover: a teal block fills the row from bottom to top
in about 700ms, all text in the row changes to `--color-on-brand`, and the name moves 24px to the
right. Keep the optional photo, never covering text.

The three numbers become large outlined teal figures.

**Done when:** all text passes 4.5:1 once the teal fill is complete, and moving the mouse quickly
across the rows leaves none of them half filled.

---

## In Sanity

Use the same texts and asterisks as in `docs/nocturne.md`. Add the asterisks only after merging into
`main`.
