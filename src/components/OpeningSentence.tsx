'use client'

import { motion, useReducedMotion, type Variants } from 'motion/react'
import { Fragment, useEffect, useRef, useState } from 'react'

import { EASE, RevealFallback } from '@/components/Reveal'
import { accentClass, splitAccent } from '@/lib/accent'

/**
 * Client Component. A section's opening sentence, rising line by line out of a
 * mask when it enters the screen — the hero's gesture, at the hero's easing,
 * applied to every section that has one. `SectionHeading` is the only caller.
 *
 * ── THE LINES ARE RENDERED, NOT WRITTEN, AND THAT IS THE WHOLE PROBLEM ─────
 * The hero's lines are AUTHORED: the asterisks say where they break, so each
 * one can be its own block with its own `overflow-hidden` mask. A sentence has
 * no such marks. It wraps to one, two or three lines depending on the text, the
 * viewport and whether Bodoni has loaded, and none of that is knowable from the
 * markup.
 *
 * The usual answer — measure the rendered lines, then rebuild the paragraph as
 * one block per line — was not taken, and the reason is what happens next: a
 * paragraph rebuilt into blocks has FROZEN line breaks. Resize the window and
 * the text cannot re-break, so the component has to tear itself back down to
 * plain text, re-measure and re-wrap on every width change, and a mis-step
 * there is a visibly wrong line break rather than a slightly wrong animation.
 *
 * So the mask is PER WORD and the delay is per line. Every word on a line has
 * an identical box and an identical delay, so they clear their masks in step
 * and the eye sees one line rising — while the text itself is still ordinary
 * wrapping inline content that re-breaks natively at every width, for ever.
 * Measurement decides only which words share a delay, and being wrong about
 * that costs a stagger step, not a layout.
 *
 * ── THE MASK CANNOT USE `overflow`, AND THIS IS NOT A PREFERENCE ───────────
 * The hero's mask is `block overflow-hidden`. Here the mask is inline, and
 * CSS 2.1 §10.8.1 is unambiguous about what that costs: an inline-block whose
 * `overflow` is anything other than `visible` takes its baseline from its BOTTOM
 * MARGIN EDGE instead of from its last line box. Every word would still align
 * with every other word — they are identical boxes — but the paragraph's first
 * baseline would move down by about a quarter of an em, dragging the sentence
 * down inside its own cell for no reason anyone could see from the markup.
 * `overflow: clip` is the same sentence of the same spec and buys nothing.
 *
 * `clip-path` is layout-neutral — it clips the painted subtree and touches
 * neither the box nor the baseline — so the clip is `inset(0)` over a box that
 * has been GROWN to the size the ink needs, by the padding-plus-negative-margin
 * pair the hero already uses. Same two numbers, same reasoning (`MASK_CLASS` in
 * `HeroText` measures them off the face); the clip edge moves out with the
 * padding, the advance width does not move at all, and `inset(0)` needs no
 * negative inset, which is the one thing about `clip-path` worth not relying on.
 *
 * ── REDUCED MOTION AND NO JAVASCRIPT ──────────────────────────────────────
 * The moving spans carry `data-line`, which is already in both of the lists
 * that put a server-rendered transform back: the reduced-motion block in
 * `globals.css` and `RevealFallback`'s <noscript>. That is not a coincidence to
 * lean on quietly — it is the hero's attribute, reused because this is the
 * hero's moving part, and both files say that adding one means adding it to the
 * other. Nothing here animates opacity, so there is no state in which a word is
 * invisible: a word is either in its place or below its own clip, and both of
 * those rules clear the transform that puts it below.
 *
 * `hidden` is byte-identical across the reduced and un-reduced branches, for
 * the reason `Reveal` spells out at length: the server cannot read a media
 * query, so a client that renders a different initial state disagrees with the
 * markup and React declines to patch it up.
 *
 * The text stays ordinary selectable text. The spaces BETWEEN words are real
 * text nodes in the paragraph rather than anything's children, so a selection
 * dragged across the sentence copies the sentence.
 */

/**
 * How long one line takes to rise, in seconds. The brief's figure.
 *
 * Local rather than shared with the hero's 1.1s, for the reason `HeroText` gives
 * for not sharing `Reveal`'s 0.7s: the curve is the house style and the duration
 * is per gesture. `EASE` is imported, and should be.
 */
const LINE_DURATION = 0.9

/** The hero's step between lines, unchanged — this is its sequence. */
const LINE_STAGGER = 0.12

/**
 * How far below its clip a word starts, as a percentage of its own box.
 *
 * The box is one line box: 1.02em at the sentence's leading. The clip sits
 * 0.18em past it and the worst ascender inks ~0.10em above the box top, so a
 * hidden word clears the clip edge when
 *
 *   RISE · 1.02em  ≥  1.02em + 0.18em + 0.10em
 *
 * which is 128%. 150% costs nothing — `EASE` spends half the distance in the
 * first tenth of the time, so further away reads as further away, not slower.
 *
 * Measured in Chrome at both sizes, lines at rest: Á clears the top by 3.2px at
 * 36px and 4.8px at 60px, and y/g clear the bottom by 1.8px and 3.6px. Hidden,
 * the word sits 8.6px / 13.8px below the clip. Nothing is cut off at either
 * end; the 36px descender is the tightest of the four.
 */
const RISE = '150%'

/**
 * The clip box, grown by the ink's overhang and then un-grown by the margins.
 *
 * Both numbers are `HeroText`'s, measured off Bodoni Moda rather than guessed:
 * 0.18em vertically covers the worst Spanish ascender (0.137em above the line
 * box) and the worst descender (0.154em below it); 0.25em horizontally covers
 * the italic's swung "f", which reaches 0.195em past its advance on the left,
 * plus what the negative tracking takes off the end of the box. An accented run
 * here is italic, so the horizontal half is not optional.
 */
const MASK_CLASS =
  'inline-block py-[0.18em] my-[-0.18em] px-[0.25em] mx-[-0.25em] [clip-path:inset(0)]'

/** One word, or one run of whitespace between two of them. */
type Token = {
  text: string
  accent: boolean
  /** Its position among the words, or null when it is whitespace. */
  word: number | null
}

/**
 * The sentence as words, with the accent grammar already resolved and the
 * whitespace kept exactly as it was written.
 *
 * `splitAccent` hands back the asterisk runs; splitting each of those on
 * whitespace with the separator captured is what keeps the spaces in the output
 * rather than inferring them back later. A marked run of two words becomes two
 * accented words, which is a real difference from `withAccent`: there the run is
 * one inline box and cannot break, here the line IS the unit and it should.
 */
function toTokens(text: string): Token[] {
  const tokens: Token[] = []
  let word = 0

  for (const run of splitAccent(text)) {
    for (const piece of run.text.split(/(\s+)/)) {
      if (piece === '') continue

      const space = /^\s+$/.test(piece)
      tokens.push({
        text: piece,
        accent: run.accent,
        word: space ? null : word++,
      })
    }
  }

  return tokens
}

/** The rise itself. `hidden` is identical in both branches — see the note. */
const rise = (instant: boolean, lineIndex: number): Variants => ({
  hidden: { y: RISE },
  shown: {
    y: 0,
    transition: instant
      ? { duration: 0 }
      : {
          duration: LINE_DURATION,
          ease: EASE,
          delay: lineIndex * LINE_STAGGER,
        },
  },
})

export default function OpeningSentence({
  text,
  className,
}: {
  text: string
  className?: string
}) {
  const shouldReduceMotion = useReducedMotion() ?? false
  const ref = useRef<HTMLParagraphElement>(null)

  // Which line each word landed on, or null until it has been measured. Null is
  // also the gate on the animation: a sentence whose words all claim line 0
  // would rise as one block, so nothing is triggered until the lines are known.
  const [lines, setLines] = useState<number[] | null>(null)

  const tokens = toTokens(text)

  useEffect(() => {
    const node = ref.current
    if (!node) return

    /**
     * Words on one line share an `offsetTop` exactly — same line box, same box
     * geometry — so grouping is a walk with one comparison and no tolerance
     * worth tuning. `offsetTop` is relative to whichever ancestor is positioned,
     * which is unknown and does not matter: every word shares it.
     *
     * Layout, not geometry, so this reads the same whether or not the rise is
     * mid-flight: `offsetTop` ignores transforms.
     */
    const measure = () => {
      let line = -1
      let top: number | null = null

      const next = Array.from(
        node.querySelectorAll<HTMLElement>('[data-word]'),
        (word) => {
          if (top === null || word.offsetTop > top) {
            line += 1
            top = word.offsetTop
          }
          return line
        },
      )

      setLines((current) =>
        current?.length === next.length &&
        current.every((value, index) => value === next[index])
          ? current
          : next,
      )
    }

    measure()

    // The width changes where the lines break; the font swapping in changes it
    // too, and changes this box's height when it does. Both arrive here.
    const observer = new ResizeObserver(measure)
    observer.observe(node)

    return () => observer.disconnect()
  }, [text])

  // Reduced motion lands on the resting state at mount: `animate`, not
  // `whileInView`, so it does not wait for a scroll that may never come. See
  // `Reveal`, which makes the same move for the same reason.
  const trigger = shouldReduceMotion
    ? { animate: 'shown' as const }
    : lines
      ? {
          whileInView: 'shown' as const,
          viewport: { once: true, margin: '-10% 0px' },
        }
      : {}

  return (
    <>
      <RevealFallback />

      <motion.p
        ref={ref}
        className={className}
        initial="hidden"
        {...trigger}
      >
        {tokens.map((token, index) =>
          token.word === null ? (
            <Fragment key={index}>{token.text}</Fragment>
          ) : (
            <span key={index} data-word="" className={MASK_CLASS}>
              <motion.span
                data-line=""
                className={
                  token.accent
                    ? `inline-block ${accentClass('page')}`
                    : 'inline-block'
                }
                variants={rise(
                  shouldReduceMotion,
                  lines?.[token.word] ?? 0,
                )}
              >
                {token.text}
              </motion.span>
            </span>
          ),
        )}
      </motion.p>
    </>
  )
}
