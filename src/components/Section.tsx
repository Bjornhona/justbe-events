import type { ReactNode } from 'react'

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
 */
function SectionHeading({ children }: { children: ReactNode }) {
  return (
    <Reveal className="mb-12">
      <h2 className="text-small text-ink-muted font-sans font-semibold tracking-widest uppercase">
        {children}
      </h2>
    </Reveal>
  )
}

export default function Section({
  id,
  tone = 'paper',
  padding = 'standard',
  heading,
  className,
  children,
}: {
  id: string
  tone?: keyof typeof TONE_CLASS
  /** `tall` is 1.5x the standard rhythm — the hero uses the same multiple. */
  padding?: 'standard' | 'tall'
  /**
   * The section's title. Every content section passes one and renders it
   * nowhere else — see `SectionHeading` for the style, and for why the two dark
   * sections pass none.
   */
  heading?: string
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
        {heading && <SectionHeading>{heading}</SectionHeading>}
        {children}
      </div>
    </section>
  )
}
