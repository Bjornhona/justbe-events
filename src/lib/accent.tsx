import type { ReactNode } from 'react'

/**
 * THE STARRED WORD, AND THE FOUR GROUNDS IT LANDS ON.
 *
 * Barbara marks one word of a phrase by wrapping it in asterisks — `aunque
 * parezca *imposible*` — and this module is what turns that into type. It used
 * to live inside `Hero`, because the claim was the only field that had an
 * accent in it. Three fields have one now (the claim, the dark band's phrase
 * and the brand band's), they sit on three different backgrounds, and a
 * `text-jb-500` hardcoded in one component cannot be right on all three. So the
 * grammar and the colour decision are here, once.
 *
 * ── THE MARK IS ITALIC, NOT JUST COLOURED ─────────────────────────────────
 * The accent is now a letterform change as well as a colour change. Bodoni
 * Moda's italic is a genuinely different design — narrower, with single-storey
 * shapes and entry strokes rather than a sheared roman — so one word in it
 * reads as emphasis even before the colour registers. That matters on the
 * brand band, where there IS no colour change (see `brand` below), and it is
 * what makes the mark survive a visitor who cannot distinguish the teal from
 * the ink around it.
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
 *            and `bands` states. jb-700 on #faf8f5 is 5.29:1, and in the dark
 *            theme it resolves to jb-500 on #0b2927, which is 6.06:1. One class,
 *            no `dark:`, and the same colour the site's links already use.
 *            NOT jb-500, which is what this used to be in every state: 2.40:1
 *            on paper, under the 3:1 bar at any size.
 *
 *   `photo`  The hero's `overlay` state — type over Barbara's photograph and
 *            the scrim `Hero` paints on it. jb-500, and it does not invert,
 *            because neither does the photograph: it is the brand step, 6.06:1
 *            on the ink-deep scrim, and the one place the raw brand teal is
 *            both legible and correct.
 *
 *   `dark`   `bg-ink-deep`, the interrupting band — `Philosophy`. This is the
 *            one ground where the teal cannot follow the page, and `Section`
 *            has the rule written out: jb-400 is 7.05:1 on the light theme's
 *            dark band, and jb-800 is 7.26:1 on the dark theme's light one.
 *            jb-700 is 2.75:1 here and fails at every size, which is why the
 *            `page` answer cannot be reused.
 *
 *   `brand`  `bg-brand-ground`, the turquoise band — `BrandBand`. The accent
 *            INHERITS: no colour class at all, so the word stays `text-on-brand`
 *            like the rest of the phrase, and the italic is the whole mark.
 *            There is no teal that works on teal — jb-800, the best of the ramp
 *            here, is 3.02:1 and shares the ground's hue, so it reads as a
 *            smudge rather than an accent. A band painted in the brand colour
 *            cannot also point at the brand colour.
 *
 * ── WHY THE SPAN IS WRITTEN OUT AND NOT A COMPONENT ───────────────────────
 * `Accent` would be the obvious shape for this and it would silently break the
 * hero. `toSegments` in `lib/lines.ts` walks the headline's React tree and
 * bails on any element whose `type` is not a string — a component is a
 * function, so the whole heading would come back unsplittable and fade in as
 * one block instead of line by line. Both exports below therefore emit a
 * literal `<span>`, and `accentClass` is what keeps them from drifting apart.
 */
export type AccentGround = 'page' | 'photo' | 'dark' | 'brand'

const ACCENT_CLASS = {
  page: 'text-jb-700 italic',
  photo: 'text-jb-500 italic',
  dark: 'text-jb-400 italic dark:text-jb-800',
  brand: 'italic',
} as const satisfies Record<AccentGround, string>

/**
 * The accent's classes for a ground. The one definition both spellings read —
 * `withAccent` below for the asterisks Barbara types in the Studio, and the
 * `t.rich` call in `Hero` for the `<accent>` tag the catalogue fallback uses.
 * Two spellings exist because a Sanity `string` field cannot hold markup and
 * the Studio is not the place to teach anyone a tag; they render identically
 * because the class comes from here.
 *
 * A helper that returned the whole `t.rich` chunk renderer would be tidier and
 * is deliberately not here: it would be a component in everything but name, and
 * the call site has to keep writing the literal `<span>` anyway — see the note
 * on `toSegments` above.
 */
export function accentClass(ground: AccentGround): string {
  return ACCENT_CLASS[ground]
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
 * `[^*]+` keeps a marked run free of asterisks, so the match cannot span from
 * one word's opening marker to the next word's. It can still hold a space —
 * `*dos palabras*` is two accented words — and every consumer handles that
 * exactly as it handles the two words of a translated `<accent>` tag.
 *
 * ── THE SPLITTER KEEPS THE MARKED WORD WHOLE ──────────────────────────────
 * Only the hero splits its phrase into lines, and this is not an accident of
 * that machinery. The accent is its own `Segment`, so `toWords` in
 * `lib/lines.ts` emits it as one word and the probe lays it out in one box — in
 * the italic, because the probe copies this span's className and the italic is
 * in it. A word only breaks if the browser breaks inside it, and `measureLines`
 * refuses to return a measurement where any word produced two client rects: the
 * heading fades in whole instead of rebuilding a line that would be clipped.
 * The punctuation case is covered by the same machinery — `aunque parezca
 * *imposible*,` leaves the comma as a separate run with no whitespace before
 * it, and two adjacent inline boxes with nothing between them give the browser
 * no break opportunity at all.
 */
export function withAccent(text: string, ground: AccentGround): ReactNode {
  const runs = text.split(/\*([^*]+)\*/)
  if (runs.length === 1) return text

  return runs.map((run, index) =>
    index % 2 === 1 ? (
      <span key={index} className={ACCENT_CLASS[ground]}>
        {run}
      </span>
    ) : (
      run
    ),
  )
}
