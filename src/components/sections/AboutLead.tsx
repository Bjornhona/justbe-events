'use client'

import {
  motion,
  useScroll,
  useTransform,
  type MotionValue,
} from 'motion/react'
import { useRef } from 'react'

import { RevealFallback } from '@/components/Reveal'

/**
 * Client Component. The introduction's FIRST paragraph, lighting up word by
 * word as the visitor scrolls it into the middle of the screen. The paragraphs
 * after it fade in the way every other block on the site does — see
 * `Positioning`, which keeps them in a `Reveal`.
 *
 * Scroll-linked, so it is the fourth exception to "a reveal is an arrival, and
 * it happens once" (`Reveal` keeps that list). The case for it is the same one
 * `ProcessThread` makes: the effect REPORTS the scroll position rather than
 * being triggered by it. A visitor who stops halfway down the paragraph should
 * find it lit halfway, because the lighting is where they have read to.
 *
 * ── THE FLOOR IS SET BY THE CONTRAST BAR, NOT BY TASTE ────────────────────
 * A visitor can stop scrolling anywhere, so the muted state is not a transient
 * — it is a state the text can sit in indefinitely, and it has to clear AA at
 * `text-lead`'s 20px, which is under the 24px large-text threshold and so takes
 * the full 4.5:1.
 *
 * `--color-ink` composited onto the band at 65%, measured both ways:
 *
 *   light   #2c2725 at 65% on #faf8f5  →  4.65:1
 *   dark    #edeae2 at 65% on #07100f  →  7.10:1
 *
 * 55% is the number this wanted to be and it measures 3.48:1 on the light
 * theme, which is a paragraph of body copy below the bar for as long as
 * somebody leaves the page alone. The effect is quieter at 65% and that is the
 * trade: the sweep is legible because it moves, not because the floor is dark.
 * If the light theme's paper ever darkens, this is one of the numbers to
 * re-measure.
 *
 * OPACITY RATHER THAN A COLOUR INTERPOLATION, which also keeps it theme-correct
 * for nothing: `--color-ink` inverts with the theme and a composited fraction of
 * it inverts with it. Animating between `ink-muted` and `ink` would have meant
 * interpolating two `var()`s, which Motion cannot do, or hard-coding four hex
 * values that stop being true the moment a token moves.
 *
 * ── REDUCED MOTION AND NO JAVASCRIPT ARE CSS ONLY ─────────────────────────
 * There is deliberately no `useReducedMotion()` in this file. The words carry
 * `data-lit`, and the reduced-motion block in `globals.css` and
 * `RevealFallback`'s <noscript> both force it to full opacity — so the server
 * and the first client render emit identical markup (the `hidden` problem
 * `Reveal` documents cannot arise), and flipping the OS setting with the tab
 * open takes effect, which a hook read once at mount would not. Both files list
 * this selector and both say that adding one means adding the other.
 *
 * The spaces between words are real text nodes in the paragraph, so the
 * sentence selects and copies as the sentence.
 */

/** Where a word starts, as a fraction of `--color-ink`. See the note above. */
const MUTED = 0.65

/**
 * How the sweep is spread across the scroll.
 *
 * `SPREAD` is where the LAST word begins lighting, so the window each word
 * lights over is what is left: the two sum to 1 and the paragraph is finished
 * exactly as the scroll range ends. A window four times the step between words
 * is what makes it read as a sweep rather than as words switching on — several
 * words are always part-lit, which is the whole effect.
 */
const SPREAD = 0.75
const WINDOW = 0.25

/**
 * One word.
 *
 * Its own component, and not a `useTransform` inside the parent's `map`, for
 * the plain reason: a hook cannot be called in a loop. One component per word is
 * the idiomatic answer and costs nothing — these are a dozen spans with one
 * motion value each, and none of them re-renders once mounted.
 */
function LitWord({
  progress,
  start,
  children,
}: {
  progress: MotionValue<number>
  start: number
  children: string
}) {
  // `useTransform` clamps at both ends, so a word is never dimmer than the floor
  // on an overscroll above the range and never brighter than full below it.
  const opacity = useTransform(progress, [start, start + WINDOW], [MUTED, 1])

  return (
    <motion.span data-lit="" style={{ opacity }}>
      {children}
    </motion.span>
  )
}

export default function AboutLead({
  text,
  className,
}: {
  text: string
  className?: string
}) {
  const ref = useRef<HTMLParagraphElement>(null)

  /**
   * 0 when the paragraph's top edge is at the bottom of the window, 1 when its
   * centre reaches the centre of the window — "finished by the time it reaches
   * the middle of the screen", stated as the two thresholds it actually is.
   *
   * The second threshold is the paragraph's CENTRE and not its start: a block
   * of four or five lines whose top edge is at the middle of the screen is a
   * block mostly below the fold, and finishing there would light the last words
   * before they were on screen to be read.
   */
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'center center'],
  })

  const pieces = toPieces(text)

  return (
    <>
      <RevealFallback />

      <p ref={ref} className={className}>
        {pieces.map((piece, index) =>
          piece.word === null ? (
            piece.text
          ) : (
            <LitWord
              key={index}
              progress={scrollYProgress}
              start={piece.word}
            >
              {piece.text}
            </LitWord>
          ),
        )}
      </p>
    </>
  )
}

/** One word, or one run of whitespace between two of them. */
type Piece = {
  text: string
  /** Where it falls in the sweep, 0 to `SPREAD`, or null when it is whitespace. */
  word: number | null
}

/**
 * The paragraph as words, with each word's place in the sweep already worked
 * out, and the whitespace kept as entries of its own so it can be rendered as
 * bare text between the spans rather than inside them.
 *
 * The positions are computed HERE rather than with a counter inside the render
 * callback, which is not a style preference: the React compiler's immutability
 * rule rejects reassigning a variable after render completes, and it is right to
 * — a counter in a `map` is state that looks like a local. Resolving the index
 * before the JSX leaves the render a pure mapping.
 *
 * `count - 1` is the divisor so the LAST word starts at `SPREAD` exactly and the
 * sweep finishes with the scroll range. A one-word paragraph has no range to
 * divide and lights at 0.
 */
function toPieces(text: string): Piece[] {
  const pieces = text.split(/(\s+)/).filter((piece) => piece !== '')
  const count = pieces.filter((piece) => !/^\s+$/.test(piece)).length
  const span = count > 1 ? SPREAD / (count - 1) : 0

  let word = 0

  return pieces.map((piece) =>
    /^\s+$/.test(piece)
      ? { text: piece, word: null }
      : { text: piece, word: word++ * span },
  )
}
