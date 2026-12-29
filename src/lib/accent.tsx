import type { ReactNode } from 'react'

/**
 * THE STARRED WORD, AND THE THREE GROUNDS IT LANDS ON.
 *
 * Barbara marks one word of a phrase by wrapping it in asterisks — `aunque
 * parezca *imposible*` — and this module is what turns that into type. It used
 * to live inside `Hero`, because the claim was the only field that had an
 * accent in it. Several fields have one now — the hero's headline, the moving
 * band's words, the four section openings — they sit on different backgrounds,
 * and a `text-jb-500` hardcoded in one component cannot be right on all of them.
 * So the grammar and the colour decision are here, once.
 *
 * ── THE MARK IS ITALIC, NOT JUST COLOURED ─────────────────────────────────
 * The accent is a letterform change as well as a colour change. Bodoni Moda's
 * italic is a genuinely different design — narrower, with single-storey shapes
 * and entry strokes rather than a sheared roman — so one word in it reads as
 * emphasis even before the colour registers, which is what makes the mark
 * survive a visitor who cannot distinguish the teal from the ink around it.
 *
 * It mattered most on the one ground where there was no colour change at all,
 * the turquoise band, and that ground is gone (see the note below the table).
 * The ground where it now does the least work is the moving band, which is set
 * in the italic end to end — there the colour is the whole mark, and the teal
 * star between the phrases is what answers the same question instead.
 *
 * The real italic cut is loaded for exactly this — see `app/fonts/index.ts`.
 * Without it the browser would shear the upright, which on a Didone looks like
 * a rendering fault rather than an italic.
 *
 * ── THE COLOUR IS A PROPERTY OF THE GROUND ────────────────────────────────
 * Four grounds, and each one is a different answer. Contrast measured against
 * the actual background in BOTH themes, remembering that `.dark` remaps jb-700
 * and jb-600 onto jb-500 and leaves jb-400, jb-500 and jb-800 alone:
 *
 *   `page`   `bg-paper` — the hero with no photograph behind it, in its `bare`
 *            and `bands` states, and the moving band under it, which is on the
 *            page's own ground. jb-700 on #faf8f5 is 5.29:1, and in the dark
 *            theme it resolves to jb-500 on #07100f, which is 7.56:1. One
 *            class, no `dark:`, and the same colour the site's links use.
 *            NOT jb-500, which is what this used to be in every state: 2.40:1
 *            on paper, under the 3:1 bar at any size.
 *
 *            On the moving band the COLOUR is the whole mark: that band is set
 *            in the display italic end to end, so the letterform half has
 *            nothing left to change. It is the one caller for which the note
 *            above about surviving a visitor who cannot tell the teal from the
 *            ink does not hold, and `MovingBand`'s teal star between the
 *            phrases is what answers it instead.
 *
 *   `photo`  The hero's `overlay` state — type over Barbara's photograph and
 *            the one flat layer `Hero` paints on it. `hero-accent`, a lighter
 *            tint of the brand teal, and it does not invert, because neither
 *            does the photograph.
 *
 *            THIS IS THE ONE GROUND THE BRAND STEP CANNOT HAVE, and it is worth
 *            knowing why rather than copying the class. jb-500's own luminance
 *            is 0.354, so a 3:1 ground has to sit under 0.085 — where the white
 *            headline lines beside it are satisfied by anything under 0.269.
 *            Holding the brand teal to the bar therefore meant darkening the
 *            photograph until it was barely a photograph, which is what three
 *            gradients were doing before D1. Taking the contrast out of the TYPE
 *            instead buys the same 3:1 with one even layer: 3.09:1 measured
 *            under the glyphs. `globals.css` has the tint and `Hero` the layer.
 *
 *   `dark`   `bg-ink-deep`, the interrupting band — `Numbers`. This is the
 *            one ground where the teal cannot follow the page, and `Section`
 *            has the rule written out: jb-400 is 7.05:1 on the light theme's
 *            dark band, and jb-800 is 6.40:1 on the dark theme's light one.
 *            jb-700 is 2.75:1 here and fails at every size, which is why the
 *            `page` answer cannot be reused.
 *
 *            NOTHING CALLS IT TODAY. The band that did was the one under the
 *            hero, and B1 made that the moving band on the page ground, which
 *            takes the `page` answer like everything else there. It is kept
 *            because `tone="dark"` is still a tone a section can ask for, and
 *            because the figures above are the work: deleting them would mean
 *            re-measuring the ramp the next time a figure or a label on that
 *            band wants marking.
 *
 * THERE WAS A FOURTH, `brand`: the turquoise band above the contact form, where
 * the accent INHERITED — no colour class at all, so the word stayed
 * `text-on-brand` like the rest of the phrase and the italic was the whole mark.
 * The reason is worth keeping even though the band is not: there is no teal that
 * works on teal. jb-800, the best of the ramp there, is 3.02:1 and shares the
 * ground's hue, so it reads as a smudge rather than an accent — a surface
 * painted in the brand colour cannot also point at the brand colour. Any future
 * accent on a filled brand surface starts from that, not from the ramp.
 *
 * ── TWO WAYS OUT OF ONE GRAMMAR ───────────────────────────────────────────
 * `withAccent` renders the mark as a span, which is what the bands want, and
 * `splitAccent` hands back the runs as data, which is what the hero wants: N3b
 * reads a marked run as a LINE of the headline rather than as a word in a
 * sentence. Both read `ACCENT_PATTERN`, so the asterisks mean the same thing in
 * both places.
 *
 * ── WHY THE SPAN IS WRITTEN OUT AND NOT A COMPONENT ───────────────────────
 * `Accent` would be the obvious shape for this. It stays a literal `<span>`
 * because the mark has to survive being taken apart and put back together by
 * whatever is rendering it, and a function component is opaque to that: the
 * hero rebuilds its headline around these runs, and a `<span>` with a class is
 * something it can place, where a component is something it would have to
 * render and then guess at. `accentClass` is what keeps the two exports from
 * drifting apart.
 */
export type AccentGround = 'page' | 'photo' | 'dark'

/**
 * The colour half of the mark, on its own, because one thing on the site wants
 * the teal without the italic: the hero's label — 11px tracked caps, where an
 * italic at that size is a smudge rather than an emphasis, and where the
 * question "which teal survives this ground" is exactly the same question.
 */
const ACCENT_COLOR = {
  page: 'text-jb-700',
  photo: 'text-hero-accent',
  dark: 'text-jb-400 dark:text-jb-800',
} as const satisfies Record<AccentGround, string>

const ACCENT_CLASS = {
  page: `${ACCENT_COLOR.page} italic`,
  photo: `${ACCENT_COLOR.photo} italic`,
  dark: `${ACCENT_COLOR.dark} italic`,
} as const satisfies Record<AccentGround, string>

/**
 * The accent's classes for a ground. The one definition every caller reads:
 * `withAccent` below, and the hero, which builds its own span around a run from
 * `splitAccent`.
 *
 * There used to be a second spelling of the mark to keep in step — the
 * catalogue's `<accent>` TAG, rendered through `t.rich`, because a Sanity
 * `string` field cannot hold markup and the Studio is not the place to teach
 * anyone a tag. `Hero` now rewrites that tag into the asterisk it means before
 * anything here sees it, so there is one grammar and this is its one class.
 */
export function accentClass(ground: AccentGround): string {
  return ACCENT_CLASS[ground]
}

/** The mark's colour without its italic — see `ACCENT_COLOR`. */
export function accentColor(ground: AccentGround): string {
  return ACCENT_COLOR[ground]
}

/**
 * `*…*`, with the marked run captured.
 *
 * `[^*]+` keeps a marked run free of asterisks, so the match cannot span from
 * one word's opening marker to the next word's. It can still hold a space —
 * `*dos palabras*` is two accented words, and in the hero it is a whole line.
 */
const ACCENT_PATTERN = /\*([^*]+)\*/

/**
 * One marked run of text, as `splitAccent` hands it back.
 */
export type AccentRun = { text: string; accent: boolean }

/**
 * The grammar itself, as data rather than as elements.
 *
 * `withAccent` below renders these straight into spans, which is what every
 * band on the site wants. The hero wants something else: N3b makes the marked
 * run a LINE of its own — indented, in the italic teal, with the plain runs
 * above and below it at the left edge — and a ReactNode cannot be broken into
 * lines after the fact without walking the tree back apart. So the split is
 * exported, and the two callers agree on where the asterisks fall because there
 * is one regular expression and both read it.
 *
 * Odd indices are inside the asterisks; see the note on the split below. Runs
 * are returned exactly as they were written, whitespace included — trimming is
 * the caller's business, and the two callers want different answers: a span
 * mid-sentence keeps the space that joins it to the word before, and a line
 * does not.
 */
export function splitAccent(text: string): AccentRun[] {
  return text
    .split(ACCENT_PATTERN)
    .map((run, index) => ({ text: run, accent: index % 2 === 1 }))
}

/**
 * One asterisk-wrapped word, as the accent span.
 *
 * Deliberately not Markdown and deliberately not a parser. `split` on a
 * capturing group hands back alternating plain and marked runs — even indices
 * outside the asterisks, odd indices inside them — which is the entire grammar:
 * no nesting, no escaping, no other syntax. A string with no asterisks comes
 * back as a single run and is returned as the plain string it was, so the
 * common case does not allocate an array of spans or change a single byte of
 * what the caller receives. An unclosed asterisk matches nothing and renders as
 * itself, which is the honest failure: a stray `*` on the page is a typo
 * somebody can see and fix, where silently eating it is not.
 *
 * The pattern lives in `ACCENT_PATTERN` above, so this and `splitAccent` can
 * never disagree about where a mark begins — the hero reads the same marks as
 * line breaks, and two copies of one regular expression is how that would
 * quietly stop being true.
 *
 * ── THE MARKED WORD STAYS WHOLE ───────────────────────────────────────────
 * Sitting inside one inline box is what keeps `*imposible*` from being broken
 * across a line by anything but the browser's own hyphenation, and what keeps
 * `aunque parezca *imposible*,` from putting the comma on a line of its own:
 * two adjacent inline boxes with no whitespace between them give the browser no
 * break opportunity at all. The hero no longer relies on this — its lines are
 * the marks now, not a measurement — but every band still does.
 */
export function withAccent(text: string, ground: AccentGround): ReactNode {
  const runs = splitAccent(text)
  if (runs.length === 1) return text

  return runs.map((run, index) =>
    run.accent ? (
      <span key={index} className={ACCENT_CLASS[ground]}>
        {run.text}
      </span>
    ) : (
      run.text
    ),
  )
}
