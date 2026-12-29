import type { ReactNode } from 'react'

import OpeningSentence from '@/components/OpeningSentence'
import Reveal from '@/components/Reveal'

/**
 * Server Component. The wrapper every landing-page section uses, so the rhythm
 * of the page is set in one file rather than re-typed per section.
 *
 * Two elements on purpose: the <section> carries the background so it runs
 * full-bleed edge to edge, and the inner <div> holds the content to a readable
 * measure. Alternating `tone` is what separates one section from the next, and
 * since N1 a 1px hairline backs it up wherever two sections share the page
 * ground — see `TONE_GROUND` below and the `[data-ground]` rule in globals.css.
 * Neither is written per section: a boundary is a fact about a pair.
 *
 * `max-w-6xl` is 72rem in Tailwind v4 and matches the header's inner container,
 * so section content lines up with the wordmark and nav above it.
 *
 * Scroll offset for anchor links is NOT set here. globals.css already does it
 * for every `section[id]` as `calc(var(--header-h) + 1.5rem)`, which tracks the
 * header height instead of hard-coding it. That rule is unlayered, so it beats
 * any `scroll-mt-*` utility we could put on this element.
 *
 * ── tone="dark" IS "THE INTERRUPTING BAND", NOT "THE DARK ONE" ────────────
 * The name is kept, and it is worth knowing what it now means. This tone's job
 * is to interrupt the page — one band that is not the page ground, so the
 * reader stops. On the light theme that is a dark band. On the dark theme a
 * dark band interrupts nothing, so `--color-ink-deep` inverts and the band
 * becomes a band of LIGHT. Same role, same name, opposite value. Do not rename
 * it to `light` for the dark theme, and do not add a fourth tone: there is one
 * interruption and this is it.
 *
 * ── WRITING CONTENT FOR IT ────────────────────────────────────────────────
 * This component sets the background and nothing else. It does NOT invert the
 * text colours for you, because it cannot know which element is a figure, a
 * label or a link — so a section that switches to `dark` and changes nothing
 * else renders near-black type on a near-black ground. Two rules:
 *
 *   TEXT     `text-paper`, dimmed with an opacity modifier for secondary copy.
 *            It needs no `dark:` of its own, and that is the whole trick:
 *            `--color-paper` and `--color-ink-deep` swap together, so the pair
 *            measures 14.56:1 on the light theme and 16.03:1 on the dark one.
 *            `text-paper/70` is 7.79:1 and 6.73:1 respectively — secondary and
 *            still AA at 13px either way. `text-ink` and `text-ink-muted` are
 *            mixed for the page ground and are unusable here in BOTH themes:
 *            they invert with the band and stay just as invisible on it.
 *
 *   ACCENTS  `text-jb-400 dark:text-jb-800`, and this one does need the
 *            exception, because the band is the one place the teal cannot
 *            follow the page. On the dark band jb-400 is 7.05:1 and the
 *            `text-jb-700` used everywhere else is 2.75:1 — failing at every
 *            size, with no large-text exemption to fall back on. On the light
 *            band the inversion runs the other way: jb-400 drops to 1.82:1 and
 *            jb-800 is 6.40:1. Note that jb-700 is NOT the answer on the light
 *            band — it maps to jb-500 under `.dark` and measures 2.12:1 there.
 *
 * `ground="dark"` in `lib/accent.tsx` is this pair, and that file carries the
 * same two figures. Nothing calls it today — the band that did is now the
 * moving band on the page ground — so a starred word in a dark section is the
 * one case these numbers are waiting for.
 *
 * ── tone="brand" IS THE ONE TONE THAT DOES NOT MOVE ───────────────────────
 * The turquoise band above the contact form. Everything above is about tones
 * whose values swap with the theme; this one does not, in either direction —
 * `--color-brand-ground` and `--color-on-brand` are both absent from the
 * `.dark` block on purpose, so the band renders identically in both themes and
 * reads as the brand rather than as part of the page. The reasoning is written
 * out at the tokens in globals.css; the short version is that a band which
 * changed with the theme would be a section, and this is a logo.
 *
 * It is also the only tone that sets its own TYPE colour. Every other tone
 * paints the ground and leaves the text to the section, because page ink is a
 * role that already tracks the ground — but `on-brand` is not a role, it is the
 * other half of a fixed pair, and a `brand` section that forgot to write it
 * would put inverting page ink on a non-inverting teal (2.0:1 on the dark
 * theme). So the pairing is applied here, once, and a section using this tone
 * needs no colour utility of its own. Black on teal measures 6.93:1.
 *
 * Like `dark`, it takes NO part in the automatic alternation in `page.tsx` —
 * see `LightTone` below. It is placed deliberately or not at all.
 */
const TONE_CLASS = {
  paper: 'bg-paper',
  alt: 'bg-paper-alt',
  dark: 'bg-ink-deep',
  brand: 'bg-brand-ground text-on-brand',
} as const

/**
 * Which KIND of ground each tone paints, which is the only thing the hairline
 * between two sections needs to know. The rule itself is one selector in
 * globals.css and the reasoning is there; this is the half of it that lives
 * with the tones, so a fifth tone cannot be added without answering the
 * question.
 *
 * `paper` and `alt` are the page's own alternation, so two of them meeting is a
 * boundary the reader has to be shown. `dark` and `brand` bring a ground of
 * their own, so the boundary is already loud and a rule beside it would be
 * furniture — which is what "except next to the phrase band and the teal band"
 * asks for, stated as a property rather than as a list of section names.
 */
const TONE_GROUND = {
  paper: 'page',
  alt: 'page',
  dark: 'own',
  brand: 'own',
} as const

/**
 * The two tones that take part in the page's alternation, which is why they are
 * named apart from `dark` and `brand`: a section on the light ground does not
 * choose its own tone any more, it is handed one by `page.tsx`, and only these
 * two are ever handed out. The other two are excluded on purpose — the
 * interrupting band and the brand band are properties of the section (see
 * above), not positions in a sequence, so a section that is one of them says so
 * itself and is skipped by the alternation.
 */
export type LightTone = 'paper' | 'alt'

/**
 * THE SECTION TITLE, AND WHY IT IS A PROP HERE RATHER THAN MARKUP THERE.
 *
 * Every content section on the page opens with the same label in the same place.
 * "The same" is the requirement, not a coincidence, so it is rendered from one
 * file — a title typed into six section components is six chances for one of
 * them to drift a size, a colour or a margin, and nothing in the page would
 * complain. This is the same argument the tone alternation makes in `page.tsx`:
 * a property shared across sections does not belong inside any one of them.
 *
 * ── WHY A SMALL LABEL AND NOT DISPLAY TYPE ────────────────────────────────
 * The sections' own content is already display type at `--text-h2` — the pillar
 * names, the project titles, the founder's name — so a section title at that
 * size would put two 72px lines in one band with nothing to choose between
 * them. At `--text-h3` it would be a heading visibly smaller than its own
 * children. So it is the page's existing label style instead: 13px Satoshi,
 * semibold, tracked, uppercase, `ink-muted` — the same style `Forbes` sets its
 * eyebrow in and `Contact` sets "O escríbenos" in. No new type style enters the
 * system, and the display type stays the loudest thing on the band.
 *
 * `text-ink-muted` measures 5.93:1 on `paper` and 5.16:1 on `paper-alt` in the
 * light theme, and 7.02:1 / 6.61:1 in the dark one — AA at 13px on all four
 * grounds. The dark theme's alt band used to be the tight one at 4.55:1 and is
 * no longer: it gained most of a point when the dark ramp went deeper, and
 * another 1.4 when D1 took it down to a near-black. The LIGHT theme's alt band
 * is the tightest of the four now, so that is the one to re-measure if
 * `--color-paper-alt` ever moves.
 *
 * ── NOT FOR tone="dark", NOR FOR tone="brand" ────────────────────────────
 * `ink-muted` is mixed for the page ground and is unusable on the interrupting
 * band in BOTH themes — it inverts with the band and stays just as invisible,
 * exactly as the note above says of `text-ink`. The one dark section has no
 * title and should not: `Numbers` is four figures, and a label over them would
 * be furniture on the one part of the page whose job is to have none. A dark
 * section that ever does want one needs `text-paper/70` (7.79:1 light, 6.73:1
 * dark) and a reason.
 *
 * `brand` is the same answer and then some. `ink-muted` measures 2.28:1 on the
 * teal in the light theme and 1.09:1 in the dark one — it inverts and the band
 * does not, so it is worse there than on the interrupting band, where at least
 * the two move together. And the band is one line by definition: a label above
 * it would be naming a section, which is exactly what it is not. It passes none.
 *
 * ── THE REVEAL IS ITS OWN ─────────────────────────────────────────────────
 * Wrapped here rather than folded into the section's content reveal, because
 * four of the six sections put a grid on `Reveal` and stagger its direct
 * children — a title inside one of those would become a grid cell and a member
 * of the stagger. The two reveals trigger within a few pixels of each other, so
 * the title and the content still arrive as one movement.
 *
 * `mb-12` is on the container, not the <h2>: the gap belongs to the block, and
 * a margin on the text would be free to collapse out through it.
 *
 * ── THE OPENING SENTENCE SITS IN THE SAME BLOCK — D3 ──────────────────────
 * Four sections now introduce themselves with a large sentence between the
 * small title and the content. It is rendered here, with the title, for the
 * reason the title is rendered here at all: the pairing is the same in all four
 * and one of four copies would eventually drift.
 *
 * THE TITLE IS STILL THE <h2> AND THE SENTENCE IS A <p>. That is not a detail
 * of markup — the sentence is the longest, loudest thing in the block and the
 * obvious candidate for the heading, and it must not be one. The page's
 * document outline is the five menu destinations; a 60px paragraph promoted to
 * a heading would put a second entry inside each band, and the sentence is copy
 * about the section rather than a name for it. `Work` and `Pillars` already
 * nest their own content under this <h2> and say so.
 *
 * ── A QUARTER OF THE WAY IN, ON THE SAME LINE ─────────────────────────────
 * `md:grid-cols-4` with NO column gap, so the sentence starts at exactly 25% of
 * the content box and the quarter is a fact rather than an approximation — a
 * `gap-x` would push it to about 26%. What keeps a long title off the sentence
 * is `md:pr-6` on the <h2> instead, which costs the quarter nothing: the
 * longest of the four titles sets at ~130px against a 276px column.
 *
 * `md:items-baseline` is what "on the same line" means here. The two are 13px
 * and 60px, so aligning their boxes would read as the label floating; aligning
 * their first baselines sets the label ON the sentence's first line, which is
 * the editorial figure this is.
 *
 * Below `md` the grid is off and the two are simply stacked, with the margin on
 * the sentence. No grid, no baseline, no quarter — at 375px a quarter of the
 * width is 94px and there is nothing to put in it.
 *
 * ── WITH NO SENTENCE, NOTHING CHANGES ─────────────────────────────────────
 * The early return is what makes "an empty field shows nothing" literal: no
 * wrapper, no grid, no empty cell — the same single <h2> inside the same
 * `mb-12` reveal the other sections have always had. A grid with one child
 * would render identically today, and the branch is cheaper than having to
 * prove that again later.
 */
const HEADING_CLASS =
  'text-small text-ink-muted font-sans font-semibold tracking-widest uppercase'

function SectionHeading({
  title,
  opening,
}: {
  title: string
  opening?: string | null
}) {
  if (!opening) {
    return (
      <Reveal className="mb-12">
        <h2 className={HEADING_CLASS}>{title}</h2>
      </Reveal>
    )
  }

  return (
    // A PLAIN DIV, NOT A `Reveal`, and the sentence is why. The title still
    // fades up the way every title on the page does; the sentence has a reveal
    // of its own now — its lines rise out of their masks — and nesting that
    // inside a block-level fade would mean watching the words arrive through a
    // second animation of the thing they are already arriving through. Each
    // half owns its entrance, and the grid owns only the layout.
    <div className="mb-12 md:grid md:grid-cols-4 md:items-baseline">
      <Reveal>
        <h2 className={`${HEADING_CLASS} md:pr-6`}>{title}</h2>
      </Reveal>

      {/* `text-ink` is written out even though the band already inherits it:
          this is the one block on a light section that states a colour, and a
          sentence that quietly took `tone`'s word for it would be the thing
          that broke if a fifth tone ever reached a titled section.

          `font-normal` is the same kind of statement. Bodoni Moda is loaded as
          the variable file, wght 400–900, so 400 is only the default until
          something nearby sets a weight — see `app/fonts/index.ts`.

          `text-balance` rather than a `ch` cap. The column IS the measure here
          (three quarters of 1104px, so ~828px), and at this size the thing
          worth controlling is not how wide the sentence runs but how evenly its
          two or three lines break.

          NOT `line-clamp-3`. "At most three lines" is a constraint on the copy
          and it is stated in the Studio, where the person writing it can act on
          it; enforced here it would silently drop words off the end of
          somebody's sentence, which is the worse failure by a distance.

          The starred run is teal AND italic — `ground="page"`, the accent the
          rest of the page ground uses. This is one of the few places the italic
          half of the mark does real work: the sentence around it is upright, so
          the letterform changes as well as the colour. See `lib/accent.tsx`.

          `OpeningSentence` rather than `withAccent` here, because the sentence
          is now rendered word by word so each line can rise out of its own
          mask. It reads the same asterisks through the same `splitAccent`, so
          the grammar is unchanged — only who assembles it. */}
      <OpeningSentence
        text={opening}
        className="font-display text-opening text-ink mt-6 font-normal text-balance md:col-span-3 md:mt-0"
      />
    </div>
  )
}

export default function Section({
  id,
  tone = 'paper',
  padding = 'standard',
  heading,
  opening,
  className,
  children,
}: {
  id: string
  tone?: keyof typeof TONE_CLASS
  /** `tall` is 1.5x the standard rhythm — the hero uses the same multiple. */
  padding?: 'standard' | 'tall'
  /**
   * The section's title. Every content section passes one and renders it
   * nowhere else — see `SectionHeading` for the style, and for why the dark
   * section passes none.
   */
  heading?: string
  /**
   * The large sentence that introduces the band, in the asterisk grammar
   * `lib/accent.tsx` defines. Optional, and four of the sections pass one — see
   * `SectionHeading`. Null or absent renders the title alone, exactly as
   * before. Ignored without a `heading`, because it is the second half of a
   * pair and a sentence with no title above it is not this figure.
   */
  opening?: string | null
  className?: string
  children: ReactNode
}) {
  return (
    <section
      id={id}
      data-ground={TONE_GROUND[tone]}
      className={[TONE_CLASS[tone], className].filter(Boolean).join(' ')}
    >
      {/* The page's vertical rhythm, set once. The empty space is the effect,
          not a side-effect of something else growing — if a section looks too
          airy, that is the intent and nothing should be enlarged to fill it.

          Both values are written out rather than computed, because Tailwind
          scans source text for class names: a template literal that built the
          clamp from a multiplier would produce no CSS at all. */}
      <div
        className={[
          'mx-auto max-w-6xl px-4 sm:px-6',
          padding === 'tall'
            ? 'py-[clamp(10.5rem,27vh,21rem)]'
            : 'py-[clamp(7rem,18vh,14rem)]',
        ].join(' ')}
      >
        {heading && <SectionHeading title={heading} opening={opening} />}
        {children}
      </div>
    </section>
  )
}
