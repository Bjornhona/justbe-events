import { Bodoni_Moda } from 'next/font/google'
import localFont from 'next/font/local'

/**
 * The two faces, defined once.
 *
 * Both layouts that render an <html> element — `[locale]/layout.tsx` and
 * `gate/layout.tsx` — need these. Next hosts one instance per call to the
 * loader, so calling it in each layout would ship two copies of the same
 * @font-face under two different generated family names. Hence this module.
 *
 * ── WHY NOT `variable: '--font-display'` DIRECTLY ──────────────────────────
 * The tokens you author against are `--font-display` and `--font-sans`, but
 * those are Tailwind theme variables, declared in the `@theme inline` block in
 * `globals.css`. Naming the raw next/font output the same thing would make that
 * block read `--font-display: var(--font-display)` — circular, and it resolves
 * to nothing. So next/font emits `--font-bodoni` / `--font-satoshi`, and the
 * theme block aliases them. Change a name here and change it there too.
 */

/**
 * Display face — headings only, and only at 28px and up. See the note on the
 * display steps in `globals.css` for where that floor is enforced.
 *
 * `next/font/google`, which is SELF-HOSTED and not a Google request: the woff2
 * and its @font-face are fetched at build time and served from our own origin,
 * so the browser never talks to fonts.gstatic.com. That is the only reason a
 * Google face is acceptable here at all — the site sets no third-party cookies
 * and makes no third-party requests, and a <link> to Google Fonts would be
 * both.
 *
 * ── WEIGHT 400, AND NOTHING ELSE ───────────────────────────────────────────
 * Bodoni Moda is a variable family (wght 400–900, plus an `opsz` axis), but
 * only one weight is ever set on this site, so only one is downloaded: a single
 * static cut per style rather than a range nothing interpolates across. 400 is
 * also the family's floor — there is no lighter cut to ask for, which is why
 * every `font-light` that used to ride along with `font-display` is gone. A
 * Didone gets its lightness from the thinness of its hairlines, not from a
 * weight axis.
 *
 * If a second weight is ever genuinely set — N6 in `docs/nocturne.md` asks for
 * 600 on the sliding phrases — this becomes `weight: '400 600'` or drops the
 * `weight` key for the full variable range. Adding a utility like `font-semibold`
 * WITHOUT changing this line gets a synthesised bold, which on a Didone smears
 * the hairlines rather than thickening the stems.
 *
 * ── TWO STYLES, BECAUSE THE ACCENT IS ITALIC ───────────────────────────────
 * `withAccent` sets the starred word in italic — see `lib/accent.tsx` — and the
 * italic of a Didone is a genuinely different letterform, not a slanted
 * upright. Without the real cut the browser would shear the roman, which on a
 * face built out of hairlines and ball terminals looks like a rendering fault.
 * This is the same reason Satoshi below loads its italic file.
 *
 * `subsets: ['latin']` is U+0000–00FF, which covers every accent the Spanish
 * and English copy contains — ñ, í, ú, á, é, ó, ü and the inverted marks — and
 * it is the subset the preload tag is emitted for. A glyph outside the subset
 * is not in the file at all, so widening this is what to do if the copy ever
 * reaches past Latin-1, not something to trim.
 *
 * `adjustFontFallback` is left at its default `true`: for `next/font/google`
 * that is a boolean, and Next derives the metric overrides from its own table
 * for this family rather than from a donor family we would have to name. The
 * explicit `fallback` array is what applies if the file genuinely fails to
 * load — all serif, so the shape of the page survives even when the face does
 * not. Didot and Bodoni MT are the two Didones already on most Macs and
 * Windows machines respectively.
 */
export const bodoniModa = Bodoni_Moda({
  subsets: ['latin'],
  weight: '400',
  style: ['normal', 'italic'],
  variable: '--font-bodoni',
  display: 'swap',
  fallback: ['Didot', 'Bodoni MT', 'Georgia', 'Times New Roman', 'serif'],
})

/**
 * Body face — everything else. Variable, wght 300–900.
 *
 * Variable file only: one request covers the whole weight range, and the static
 * cuts in this folder stay unused. Keep them anyway — they are the licensed
 * download, and `font-variation-settings` support is the only thing that would
 * send us back to them.
 *
 * The italic axis is a separate file: prose from Sanity can contain <em>, and
 * without it the browser synthesises a slant by shearing the upright.
 *
 * `adjustFontFallback: 'Arial'` makes Next emit a metric-adjusted fallback
 * (`size-adjust`, `ascent-override`, …) derived from Arial, so the paint before
 * the woff2 lands occupies the same box as the real face and nothing reflows.
 * Satoshi is a sans, so Arial is the right donor.
 */
export const satoshi = localFont({
  src: [
    {
      path: './Satoshi-Variable.woff2',
      weight: '300 900',
      style: 'normal',
    },
    {
      path: './Satoshi-VariableItalic.woff2',
      weight: '300 900',
      style: 'italic',
    },
  ],
  variable: '--font-satoshi',
  display: 'swap',
  adjustFontFallback: 'Arial',
  fallback: [
    '-apple-system',
    'BlinkMacSystemFont',
    'Segoe UI',
    'Helvetica Neue',
    'Arial',
    'sans-serif',
  ],
})
