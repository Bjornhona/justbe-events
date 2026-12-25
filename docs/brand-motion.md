# Brand motion

Three prompts, after A1 and A2 from `theme-and-motion.md`. Everything here works in both themes.

---

## T3 — The Tiffany band

> Barbara's brief specifies teal as the hero colour for backgrounds, with black type on it, closing
> on "fondo azul Tiffany, logotipo negro". This is that, as a band above the contact form.
>
> **Tokens**, in `@theme`:
>
> ```css
> --color-brand-ground: var(--color-jb-500);
> --color-on-brand: #171a19;
> ```
>
> **Neither flips in `.dark`.** That is the point: the band is identical in both themes, so it reads
> as the brand rather than as part of the page. Add a comment in `globals.css` saying so, or someone
> will "fix" it later.
>
> **Section tone.** Add `tone="brand"` to `Section` alongside `paper`, `alt` and `dark`: ground
> `--color-brand-ground`, type `--color-on-brand`. It takes no part in the automatic alternation in
> `page.tsx` — like `dark`, it is placed deliberately.
>
> **The band.** Full-bleed, one line at `--text-h2`, centred, generous vertical padding. The text
> comes from a new `localeString` on `siteSettings` named `brandBand`, title "Franja de marca",
> description "La frase sobre fondo turquesa, encima del formulario. Vacía, la franja no aparece."
> Empty field, no section — same rule as every other band.
>
> Placed between the team section and Contacto.
>
> **Acceptance**
>
> - Identical in both themes, verified side by side
> - Black type on teal passes 4.5:1
> - Empty field renders nothing, and the section alternation above it is unaffected
> - 1440 and 375

---

## M1 — The phrase that crosses the screen

> A single oversized phrase sliding right to left, continuously, behind the content. One component,
> used in two places, with a `variant` prop for how it sits against what is behind it.
>
> **Content.** Two `localeString` fields on `siteSettings`, because the two placements carry
> different phrases — the same one twice reads as wallpaper. `marqueePhrase`, title "Frase en
> movimiento 1", and `marqueePhraseAlt`, title "Frase en movimiento 2", both with description "Frase
> grande que cruza la pantalla. Vacía, no aparece." Each placement renders nothing when its field is
> empty.
>
> Long phrases are better here than short ones: a short phrase repeats too often across the track
> and stops reading as language.
>
> **The component.** A track holding the phrase repeated enough times to fill twice the viewport
> width, translated with `translate3d` on a linear loop of roughly 45 seconds, inside an
> `overflow-hidden` wrapper. Only `transform` animates — nothing that triggers layout. `aria-hidden`
> throughout: it is texture, not content, and a screen reader hitting the same phrase six times is a
> bug.
>
> Type at `--text-display` scale or larger, uppercase, in Clash Display, tracking tightened.
>
> **Variant `page`** — behind the process section, carrying `marqueePhraseAlt`. Colour is
> `--color-ink` at 7% alpha, so it tints correctly in both themes without a second token. No blend
> mode: against a flat ground the alpha is predictable and a blend is not.
>
> **Variant `media`** — in the hero, when there is an image, carrying `marqueePhrase`. This is the
> one that interacts with the photograph. Layer order, bottom to top: **image → phrase → scrim → headline**. The phrase is
> pinned white in both themes (not `--color-paper`, which turns dark in `.dark`), with `mix-blend-mode: soft-light`, so it lifts where the photograph is light and
> almost vanishes where it is dark, and the existing scrim then dims the whole thing beneath the
> headline. That ordering is what keeps the headline readable without having to tune the phrase: the
> scrim is already doing the work.
>
> Where `mix-blend-mode` is unsupported, fall back to white at 10% alpha. Do not use
> `difference` or `exclusion` — on a photograph the result is unpredictable and can land on the
> headline's colour.
>
> **Under Reduce Motion** the track does not animate. It renders static at an offset that looks
> deliberate — not at position zero, which reads as a mistake.
>
> **Acceptance**
>
> - No horizontal scrollbar at any width from 320px up
> - The loop has no visible seam
> - In the hero, the headline's contrast is unchanged from today, measured, with the phrase behind it
> - Static under Reduce Motion, at a deliberate offset
> - In the hero, the phrase is subtle but visibly there, in both themes
> - Either field left empty renders nothing in its own placement
> - Both themes, 1440 and 375
> - No layout thrash: the animation touches `transform` only

---

## M2 — The about text fills as you read it

> The paragraphs in `Positioning.tsx` go from `--color-ink-muted` to `--color-ink` word by word as
> the section passes through the viewport.
>
> Split each paragraph into words, keeping the existing paragraph splitting intact. Each word's
> colour is driven by the section's scroll progress with a per-word offset, so the fill sweeps
> through the block rather than fading it as a whole. The sweep completes while the section is still
> fully in view — not at the moment it leaves, which nobody sees.
>
> Words must stay selectable and copyable, and the paragraphs must keep wrapping normally. A word is
> a span, not a block.
>
> **Under Reduce Motion**, every word is at `--color-ink` from the start.
>
> **Acceptance**
>
> - The sweep reads left to right, top to bottom, and finishes before the section leaves the viewport
> - Text is selectable and the copied result has normal spacing
> - No reflow at any width
> - Reduce Motion shows fully coloured text with no animation
> - Both themes — the muted and full colours are tokens, so this should need no dark-mode work

---

## Studio, after T3 and M1

| Field | Value |
| --- | --- |
| Frase en movimiento 1 — hero (ES) | Una nueva energía. Infinitas posibilidades. |
| Frase en movimiento 1 — hero (EN) | A new energy. Infinite possibilities. |
| Frase en movimiento 2 — process (ES) | No importa lo que imagines. Nosotros encontramos el cómo. |
| Frase en movimiento 2 — process (EN) | Whatever you imagine, we'll find the how. |
| Franja de marca (ES) | Tú imaginas. Nosotros lo hacemos realidad. |
| Franja de marca (EN) | You imagine it. We make it real. |

The hero headline and the dark band are existing Studio fields; their text is in *Textos de la web*.
Don't repeat either line on a marquee.
