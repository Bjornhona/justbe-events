import type { ReactNode } from 'react'

/**
 * Server Component. The wrapper every landing-page section uses, so the rhythm
 * of the page is set in one file rather than re-typed per section.
 *
 * Two elements on purpose: the <section> carries the background so it runs
 * full-bleed edge to edge, and the inner <div> holds the content to a readable
 * measure. Alternating `tone` is what separates one section from the next —
 * there are no rules or borders between them.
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
 *            measures 14.6:1 on the light theme and 14.8:1 on the dark one.
 *            `text-paper/70` is 7.79:1 and 5.70:1 respectively — secondary and
 *            still AA at 13px either way. `text-ink` and `text-ink-muted` are
 *            mixed for the page ground and are unusable here in BOTH themes:
 *            they invert with the band and stay just as invisible on it.
 *
 *   ACCENTS  `text-jb-400 dark:text-jb-800`, and this one does need the
 *            exception, because the band is the one place the teal cannot
 *            follow the page. On the dark band jb-400 is 7.05:1 and the
 *            `text-jb-700` used everywhere else is 2.75:1 — failing at every
 *            size, with no large-text exemption to fall back on. On the light
 *            band the inversion runs the other way: jb-400 drops to 2.2:1 and
 *            jb-800 is 7.25:1. Note that jb-700 is NOT the answer on the light
 *            band — it maps to jb-500 under `.dark` and measures 2.46:1 there.
 *
 * There is no accent in a dark section today; this is written down so the
 * first one that needs a link does not have to re-derive it.
 */
const TONE_BG = {
  paper: 'bg-paper',
  alt: 'bg-paper-alt',
  dark: 'bg-ink-deep',
} as const

/**
 * The two tones that take part in the page's alternation, which is why they are
 * named apart from `dark`: a section on the light ground does not choose its own
 * tone any more, it is handed one by `page.tsx`, and only these two are ever
 * handed out. `dark` is excluded on purpose — the interrupting band is a
 * property of the section (see below), not a position in a sequence, so a
 * section that is dark says so itself and is skipped by the alternation.
 */
export type LightTone = 'paper' | 'alt'

export default function Section({
  id,
  tone = 'paper',
  padding = 'standard',
  className,
  children,
}: {
  id: string
  tone?: keyof typeof TONE_BG
  /** `tall` is 1.5x the standard rhythm — the hero uses the same multiple. */
  padding?: 'standard' | 'tall'
  className?: string
  children: ReactNode
}) {
  return (
    <section
      id={id}
      className={[TONE_BG[tone], className].filter(Boolean).join(' ')}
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
        {children}
      </div>
    </section>
  )
}
