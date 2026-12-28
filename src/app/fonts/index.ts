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
 * ── THE OPTICAL SIZE AXIS IS WHY THIS IS THE VARIABLE FILE ─────────────────
 * This used to ask for `weight: '400'`, which downloads a single static cut and
 * is the smaller file by a wide margin. It is also, for a Didone, the wrong
 * file: Bodoni Moda's `opsz` axis is the entire difference between the face
 * that is meant to be read at 11px and the face that is meant to be read at
 * 120px. Set the static cut and the browser draws the hero headline in a
 * TEXT-sized design — stems built to survive small sizes, hairlines thickened
 * so they do not drop out — which at 136px reads as a heavy, slightly clumsy
 * Bodoni. The display end of the same axis is where the hairlines go thin and
 * the contrast opens up, and that is the whole look N3b asks for.
 *
 * So: no `weight` key, which makes this the variable file (wght 400–900 plus
 * `opsz`), and `axes: ['opsz']` to keep the optical axis in it — next/font
 * subsets a variable font down to `wght` alone unless the extra axes are named,
 * so without that line the file is variable and still draws one optical size.
 *
 * `font-optical-sizing: auto` is the CSS default and is what then drives the
 * axis off the computed font-size. `globals.css` sets it explicitly all the
 * same — see the note there — because the one value that silently undoes all of
 * this is `none`, and a reader of that file should not have to come here to
 * find out that it matters.
 *
 * WEIGHT 400 AND NOTHING ELSE, still. The range is in the file now, but nothing
 * on the site sets another step: every title is 400, and 400 is also the
 * family's floor — there is no lighter cut to ask for, which is why every
 * `font-light` that used to ride along with `font-display` is gone. A Didone
 * gets its lightness from its hairlines and its optical size, not from a weight
 * axis. N6 in `docs/nocturne.md` asks for 600 on the sliding phrases, and that
 * now needs no change here: the weight is already in the file.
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
  axes: ['opsz'],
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
