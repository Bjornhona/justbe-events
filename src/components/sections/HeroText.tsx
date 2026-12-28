'use client'

import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type Variants,
} from 'motion/react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'

import { EASE, RevealFallback } from '@/components/Reveal'
import { accentClass, accentColor, splitAccent } from '@/lib/accent'

/**
 * The hero's text stack, and the one piece of bespoke motion on the site.
 *
 * `Reveal` fades a block in as a single element, which is right everywhere else
 * and wrong here: the headline is the page, and lines arriving one after
 * another is the difference between a page that opens and a page that appears.
 * So this component owns the sequence, and `Reveal` is left generic.
 *
 * ── FIVE BLOCKS, IN ONE ORDER ─────────────────────────────────────────────
 * N3b replaced a headline-and-lead with a composition, and the order is the
 * composition: a tracked label, three headline lines, a hairline rule, and
 * under it the intro on the left with the button on the right. The entrance
 * runs in exactly that order, because it is the order the eye reads it in.
 *
 *   t=0.08   the label fades up
 *   t=0.20   line 1 rises out of its mask and straightens from a 2° tilt,
 *            over 1.1s, then one line every 120ms
 *   t=1.17   the rule and the intro, as the last line is landing
 *   t=1.29   the button
 *   t=1.72   done
 *
 * ── WHERE THE LINES COME FROM, AND WHY THERE IS NO PROBE ANY MORE ─────────
 * They are written. The headline field carries the asterisk grammar every band
 * on this site uses (`lib/accent.tsx`), and in the hero a marked run is a LINE
 * rather than a word: what is between the asterisks gets a line of its own, in
 * the italic teal, indented on desktop, with the plain runs above and below it
 * at the left edge. See `headlineLines`.
 *
 * This replaced a measured split — a hidden probe that laid the heading out at
 * the real measure, in the real face, read the line boxes back and rebuilt the
 * heading from them (`lib/lines.ts`, deleted with this change). That machinery
 * was the only honest way to animate "each RENDERED line" of a ragged
 * paragraph, and the paragraph is gone: these lines are editorial, the breaks
 * are Barbara's, and the browser is not being asked where they fall.
 *
 * Three things follow, and all three are the point. There is nothing to wait
 * for, so `HEAD_START` is now really 0.2s after the page appears rather than
 * 0.2s after Bodoni Moda settles — the old code could not promise that and the
 * plan asked for it. There is no re-split on resize, so a dragged window
 * reflows the text inside its mask like any other text. And the tilt below can
 * stop tiptoeing around a measurement it would have corrupted.
 *
 * ── AND THEN IT LEAVES ────────────────────────────────────────────────────
 * The whole stack fades out as the hero scrolls away, so that nothing is
 * sliding under the header while it is still being read. That is scroll-linked
 * rather than a reveal, which `Reveal` asks to be justified: a reveal happens
 * once on arrival, and this is the departure. See `FADE_SHARE`.
 *
 * ── SSR, AND WHY THERE IS NO FLASH ────────────────────────────────────────
 * Every block is server-rendered, in final size and position, at `opacity: 0` —
 * the same deal every section on this site makes. Markup paints the moment it
 * streams, long before hydration, so text that is visible in the SSR HTML and
 * then pushed down to `y: 220%` would visibly blink out. Hidden-then-revealed
 * is the only order with no flash in it. The two escape hatches `Reveal`
 * documents cover the cases where the reveal never runs: `RevealFallback` for
 * no JS, and the `prefers-reduced-motion` rule in `globals.css` for a
 * preference flipped mid-session.
 *
 * ── REDUCED MOTION ────────────────────────────────────────────────────────
 * Everything lands on its resting state on mount with `duration: 0`. As in
 * `Reveal`, the `hidden` variants are byte-identical across both branches —
 * varying `initial` by the hook is a hydration mismatch that React refuses to
 * patch up, and leaves the hero invisible forever. That bug is documented at
 * length in `Reveal`; it applies here unchanged.
 */

/**
 * How long one line takes to rise out of its mask, in seconds.
 *
 * Local rather than `Reveal`'s exported `DURATION`: that 0.7s is the whole
 * site's reveal — every section, every card — and the hero's line is 1.1s.
 * Sharing the constant would have meant slowing all of them down to change this
 * one. The EASING is still shared, and should be: the curve is the house style,
 * the duration is per gesture.
 */
const LINE_DURATION = 1.1

/** 120ms between lines. Enough to read as a sequence, not as a delay. */
const LINE_STAGGER = 0.12

/** A beat before the first line rises, so the page is still rather than busy
 *  at the moment it arrives. */
const HEAD_START = 0.2

/** The label goes one stagger step ahead of the first line — it is the thing
 *  above the headline, so it is the thing before it. */
const LABEL_LEAD = LINE_STAGGER

/**
 * The tilt each line straightens out of, in degrees, about its own bottom-left
 * corner — so a line pivots up from where it starts being read.
 *
 * Two degrees is the largest angle that is unmistakably deliberate and still
 * cannot clip; `RISE` is where that is worked out, because the two numbers are
 * one problem. `origin-bottom-left` is half of it: the end of the line nearest
 * the pivot barely moves, so the whole of the lift is spent on the far end.
 * Centring the origin would halve the lift and also pivot about the middle of a
 * full-width block rather than the middle of the words in it, which on a short
 * line is a long way from either end of the type.
 *
 * Positive, so the far end starts LOW and swings up — the same direction as the
 * rise, rather than against it.
 */
const TILT = 2

/**
 * How far below its mask a line starts, as a percentage of its own height.
 *
 * 220% looks like a lot and is the smallest number that is actually safe, for a
 * reason the old 110% did not have to face: the mask is no longer a 1.6em box
 * holding a 1.02em line. It is the line's own box plus `MASK_PAD` of padding,
 * because a line can now WRAP — on a phone a written line is sometimes two
 * rendered ones — and a mask that bought its clearance from `line-height`
 * would have opened the gap between those two rendered lines to 1.6em.
 *
 * So the clearance is padding, which is a fixed 0.18em rather than a share of
 * the box (`MASK_CLASS` has where that 0.18 comes from), and the hidden line
 * has to clear a bottom edge that is only 0.18em below the line box. Worst case
 * is the first frame, where the 2° tilt has also lifted the far end of the line
 * by W·sin(2°) — 38px across the 1104px measure, which is a THIRD of a line box
 * at the desktop size. Writing h for the line box, e for one em and W for the
 * measure, the ink of a hidden line clears the mask when
 *
 *   RISE·h  −  0.137e  −  0.0349·W   ≥   h + 0.18e
 *
 * where 0.137e is how far an "Á" inks above its own line box at 0.95 leading.
 * The awkward term is W/e: the taller the viewport the smaller the type and the
 * worse the ratio, so the binding case is a WIDE, SHORT window — 1440x500,
 * where the clamp has dropped the type to 65px against the same 1104px measure.
 * There 220% clears by 15px; at 1440x800 it clears by 47px; at 375 it clears by
 * 13px. 200% fails the first of those, which is why this is not a round number.
 *
 * The travel is not a cost. `EASE` is an expo curve that spends half the
 * distance in the first tenth of the time, so a longer rise reads as a line
 * arriving from further away, not as a line moving for longer.
 */
const RISE = '220%'

/**
 * When the rule and the intro start, as a fraction of the last line's own
 * travel, and how long they take once they do.
 *
 * A fraction rather than a flat number of seconds, because the line's duration
 * is a number the brief sets and this has to follow it: two thirds of 1.1s is
 * 0.73s. Written as the ratio, the relationship the sequence is built on — "the
 * tail starts when the final line is two thirds of the way home" — survives the
 * next change to `LINE_DURATION` instead of quietly becoming a different
 * sequence.
 */
const TAIL_OVERLAP = 2 / 3
const TAIL_DURATION = 0.55

/** The button comes after the rule and the intro, by one line's stagger. */
const TAIL_STAGGER = LINE_STAGGER

/** How far the label, the rule, the intro and the button rise as they fade in. */
const TAIL_RISE = 16

/**
 * How much of the scroll THROUGH THE HERO is spent fading out.
 *
 * The brief names the photograph's parallax and the type's fade as one
 * scroll-linked pair — 70% of the hero's own height, against the photograph's
 * 100% of it — so they are measured against the same thing, and the hero's
 * height is the only number either of them needs.
 *
 * That is a longer fade than the rule it replaced (three quarters of the
 * stack's own distance to the header, which in `overlay` was as little as 66px
 * of scroll), so the type now goes under the header while it is still partly
 * there. What makes that acceptable is the header S1 built: `--color-paper` at
 * 75% over a 12px blur, which diffuses what goes under it rather than letting
 * it collide with the labels. A transparent header would make this the wrong
 * number.
 */
const FADE_SHARE = 0.7

/**
 * Below this the stack is invisible, so it stops taking the pointer.
 *
 * The brief's rule is that the button can be clicked for as long as it is
 * visible, which cuts both ways: no `pointer-events: none` while anything is on
 * screen, and none left behind once nothing is. By the time this trips the
 * stack is also behind the header, so there is nothing to lose and an invisible
 * CTA to stop catching clicks.
 */
const FADED_OUT = 0.05

/**
 * The cursor tilt: how far the stack leans, in degrees on each axis.
 *
 * 3.5°, up from the 2.5° N3 built, and the reason is the width of the thing
 * being tilted: the wrapper is the full 1104px content measure, so what the
 * angle has to be big enough to do is move its left and right EDGES. At 3.5°
 * through a 1200px perspective the left edge of the headline travels 31px as
 * the cursor crosses the hero — 16px out and 15px back, which is past the 20px
 * the plan asks for and still under the point where the block reads as
 * rotating rather than as leaning.
 *
 * The ceiling is also what keeps the CTA honest: the brief asks for a button
 * that is easy to click while tilted, and at this angle its hit box is within a
 * few pixels of where it is drawn.
 */
const TILT_MAX = 3.5

/**
 * Stiffness 60, damping 20 — the brief's numbers, and worth reading rather than
 * copying: with Motion's default mass of 1 the damping ratio is 20 / (2·√60) =
 * 1.29, so the spring is overdamped and cannot overshoot. The tilt therefore
 * follows the cursor without ever wobbling past it, which is the difference
 * between "glides" and the springy card-tilt this is otherwise one line away
 * from being.
 */
const TILT_SPRING = { stiffness: 60, damping: 20 }

/**
 * Who gets the tilt. A cursor is the input, so the question is not screen width
 * but whether there is a pointer that can hover and aim: a tablet reports
 * `pointer: coarse`, and a touch laptop reports both, which is why the pointer
 * type of each event is checked as well.
 */
const DESKTOP_POINTER = '(hover: hover) and (pointer: fine)'

/** A 0–1 position across the hero as -1 at one edge and +1 at the other. */
const axis = (ratio: number) => Math.min(1, Math.max(-1, ratio * 2 - 1))

/**
 * The label: 11px, tracked a third of an em, in the ground's teal.
 *
 * Satoshi at 400 rather than the lighter weight the rest of the page moved to
 * in N3b — this is the smallest type in the hero, and `--text-small`'s note in
 * `globals.css` has the argument: a 300 weight's strokes are thin in absolute
 * terms, and at 11px they stop resolving. The tracking is what makes it read as
 * a label rather than as a very small sentence.
 *
 * ── THE LEADING IS FOR THE SECOND LINE ────────────────────────────────────
 * 1.7, where this was `leading-none`. Set solid, a one-line label is fine and a
 * two-line one is a block: caps have no descenders to open the gap, the
 * tracking stretches each line sideways, and the two rows close up into a
 * texture. The label wraps at 375 in both languages and at 1024 in Spanish, so
 * the two-line case is the normal one on a phone rather than an edge.
 *
 * 1.7 and not the page's usual body leading, because the type is tracked a
 * third of an em: the wider the letters are spaced the further apart the lines
 * have to be for the eye to keep reading across rather than down. It costs
 * nothing when the label fits on one line — a single line box is as tall as it
 * needs to be, and `mt-10` on the headline below is measured from the box.
 */
const LABEL_CLASS =
  'font-sans text-[0.6875rem] leading-[1.7] font-normal tracking-[0.32em] uppercase'

/**
 * Everything about the headline except its colour.
 *
 * `text-left` and not the `text-center md:text-left` this used to carry: the
 * composition is a left edge now — the label, the first line, the rule and the
 * intro all start at the same x, and the one indented line is measured from it.
 * Centring the phone layout would take that edge away on the only screen where
 * it is the whole structure.
 *
 * No `text-balance`: balancing is a rag-shaping instrument, and there is no rag
 * left to shape. The breaks are written.
 */
const HEADLINE_CLASS = 'font-display text-hero flex flex-col text-left'

/**
 * The intro: 14px over 20px, at most 24rem wide.
 *
 * `max-w-96` is 24rem and binds at every viewport this is read on, which is the
 * point of it — the intro is a caption under a rule, not a paragraph, and the
 * short measure is what keeps it reading as one.
 */
const INTRO_CLASS = 'font-sans max-w-96 text-[0.875rem]/[1.25rem] font-light'

/**
 * The two grounds this stack is read on, and every colour that differs between
 * them.
 *
 * `ink` is the page's own ground — the hero's `bare` and `bands` states. `paper`
 * is `overlay`: type on a photograph, over the scrim `Hero` paints.
 *
 * `ink` needs no `dark:` — its tokens are roles and they invert with the page.
 * `paper` carries one on every line, and `Hero` explains it at length where the
 * scrim is painted: the photograph and its scrim hold still across the two
 * themes, so the light colour on them is `paper` on the light theme and `ink`
 * on the dark one. The two columns therefore converge in dark mode, which is
 * correct and not a mistake to tidy up.
 *
 * The rule and the intro take the brief's 15% and 85% of that light colour. The
 * headline takes all of it: it is the one thing on the hero that never gives
 * any contrast away.
 *
 * `ground` is which teal the ACCENTED LINE uses — see `lib/accent.tsx`, which
 * holds that decision for all four grounds on the site. It is derived here
 * rather than passed in because it is not an independent choice: a stack on the
 * photograph is `photo` and a stack on the page is `page`, and two props that
 * must agree are one prop and a bug waiting.
 *
 * ── THE LABEL IS THE ONE COLOUR THAT IS NOT THE ACCENT'S ─────────────────
 * It used to be, and on the page ground it still is: `accentColor('page')` is
 * jb-700, which is the teal that clears paper at small sizes in both themes,
 * and reading it from there is what keeps one decision in one place.
 *
 * On the PHOTOGRAPH it cannot be. The accent's `photo` answer is jb-500, which
 * is right for the thing it was measured for — a word at 104px, where the bar
 * is 3:1 — and wrong for 11px tracked caps, where the bar is 4.5:1 and the
 * brightest pixel of the frame decides. Measured over the lit half of the
 * current photograph, jb-500 at that size came out at 1.36:1. So the label
 * takes `--color-hero-label`, a tint of the same hue light enough to survive a
 * photograph; `globals.css` has the argument and the numbers. The italic
 * headline line keeps jb-500, which is the brand, unchanged.
 */
const TONE = {
  ink: {
    ground: 'page',
    label: accentColor('page'),
    headline: 'text-ink',
    rule: 'bg-ink/15',
    intro: 'text-ink/85',
  },
  paper: {
    ground: 'photo',
    label: 'text-hero-label',
    headline: 'text-paper dark:text-ink',
    rule: 'bg-paper/15 dark:bg-ink/15',
    intro: 'text-paper/85 dark:text-ink/85',
  },
} as const

/**
 * The mask. `overflow-hidden` is the whole effect — the line is clipped to its
 * own box and rises into it.
 *
 * Padding plus a matching negative margin, vertically and horizontally: the
 * clip edge moves out by the padding, the layout box does not move at all, and
 * — unlike the `line-height` trick this replaced — nothing about it changes
 * when a written line wraps to two rendered ones.
 *
 * The vertical 0.18em is measured off the face at `--text-hero`'s 0.95 leading.
 * The content box is 1.53em (ascent 1.13, descent 0.40) centred on a 0.95em
 * line box, so it hangs 0.29em out at each end — but the INK inside it reaches
 * less far: the worst Spanish ascender is "Á" at 0.977em above the baseline,
 * which is 0.137em above the line box, and the worst descender is the
 * "Ñgjpqy" set at 0.264em below it, which is 0.154em below the line box.
 * 0.18em covers both with a little to spare and is the smallest number that
 * does. It is deliberately NOT the 0.29em that would contain the whole content
 * box: every em of padding here is an em `RISE` has to clear.
 *
 * The horizontal 0.25em is the italic's. The widest overhang in the roman is
 * 0.068em; in the italic that an accented line is set in, Bodoni's swung "f"
 * reaches 0.195em to the left of its advance and 0.142em to the right of it.
 * Add the 0.03em that `--text-hero`'s negative tracking takes off the end of
 * the box and the worst case is 0.21em, so 0.25em clears it. A stretched flex
 * item's content width is unchanged by padding plus matching negative margin,
 * so the line still breaks where it would have.
 */
const MASK_CLASS =
  'block overflow-hidden py-[0.18em] my-[-0.18em] px-[0.25em] mx-[-0.25em]'

/**
 * How far an accented line starts in, on desktop.
 *
 * 8vw of the SCREEN, not of the container: the indent is a proportion of the
 * window the reader is looking at, and at the 1440px the plan measures it is
 * 115px — about one word of the headline. Padding on the moving line rather
 * than a margin on its mask, because the mask's own negative margins are
 * load-bearing and a second margin on the same element would have to be spelled
 * as arithmetic against them.
 *
 * Nothing below `md`, as the brief asks: on a phone the indent would eat a
 * third of the measure and the line would wrap to pay for it.
 */
const INDENT_CLASS = 'md:pl-[8vw]'

/**
 * The dot. One filled circle that REPLACES the headline's final full stop —
 * never follows it. It is the last thing on the last line, on the same baseline
 * as the word before it, and `dropFinalStop` takes the written stop away so the
 * hero never shows both marks for one piece of punctuation.
 *
 * It belongs to the hero's no-media states and nothing else — with a video or
 * an image band above the type there is already something to look at, and
 * `Hero` passes `showDot` accordingly.
 *
 * ── GEOMETRY, MEASURED OFF THE FACE ───────────────────────────────────────
 * `text-hero` on the dot itself, so every `em` is a fraction of the headline's
 * own clamped size and the circle tracks the type from 38px to 136px without a
 * second clamp. Both numbers are properties of the display face, read with
 * `TextMetrics` in the browser rather than guessed:
 *
 *   0.47em   the x-height. 'x' inks to 0.460em and the round 'o' to 0.4695em —
 *            a circle is a round glyph, so it takes the overshoot and matches
 *            the lowercase it sits beside.
 *   0.25em   one space, as a margin rather than a real one: a space is a break
 *            opportunity, and the dot would be free to wrap onto a line of its
 *            own.
 *
 * `inline-block` with no content puts its bottom margin edge on the text
 * baseline, so it sits on the baseline exactly, with no vertical nudging.
 *
 * ── THE MARGIN IS NOT ENOUGH TO KEEP IT OFF A LINE OF ITS OWN ─────────────
 * An `inline-block` is an atomic inline, which the line-breaking algorithm
 * treats as an object replacement character — class CB, whose rule (UAX #14,
 * LB20) allows a break on BOTH sides of it however it was reached. Taking the
 * space out removes the obvious break opportunity and not the real one.
 *
 * So the dot never stands alone in the markup either: `NOWRAP_CLASS` below
 * wraps it together with whatever it follows, and `HeroText` works out what
 * that is. D1 asks for the dot to stay with the last word at every width, which
 * is a promise about the worst line the browser can produce — not about the
 * three or four widths it was looked at on.
 */
const DOT_CLASS =
  'bg-jb-500 text-hero ml-[0.25em] inline-block size-[0.47em] rounded-full align-baseline'

/**
 * The dot and the thing it closes, as one unbreakable inline.
 *
 * It holds at most one word plus the dot, so there is nothing here that can
 * overflow a narrow screen: the line before it still breaks wherever it likes,
 * and only the last 5–10 characters of the headline are glued together.
 */
const NOWRAP_CLASS = 'whitespace-nowrap'

/** The label, the rule, the intro and the button: a fade with a 16px rise. */
const fadeUp = (instant: boolean, delay: number): Variants => ({
  hidden: { opacity: 0, y: TAIL_RISE },
  shown: {
    opacity: 1,
    y: 0,
    transition: instant
      ? { duration: 0 }
      : { duration: TAIL_DURATION, ease: EASE, delay },
  },
})

/**
 * One line: it rises out of the mask and straightens from `TILT` at the same
 * time. Transform only — the mask does the hiding, so a line never animates its
 * opacity.
 *
 * The delay is baked into the variant per line rather than read from `custom`
 * with a dynamic variant. That spelling looks tidier and does not work here:
 * with the lines a level below the heading (h1 > mask > line), `custom` did not
 * reach the resolver, and Chrome's animation list showed one line animating
 * with no delay at all instead of three in sequence. Verified both ways through
 * the Animation domain.
 */
const line = (instant: boolean, index: number): Variants => ({
  hidden: { y: RISE, rotate: TILT },
  shown: {
    y: 0,
    rotate: 0,
    transition: instant
      ? { duration: 0 }
      : {
          duration: LINE_DURATION,
          ease: EASE,
          delay: HEAD_START + index * LINE_STAGGER,
        },
  },
})

/** When the tail starts: as the last line is landing, not after it. */
const tailDelay = (lineCount: number, step = 0) =>
  HEAD_START +
  Math.max(0, lineCount - 1) * LINE_STAGGER +
  TAIL_OVERLAP * LINE_DURATION +
  step * TAIL_STAGGER

/** One written line of the headline. `tail` is punctuation that followed an
 *  accented run and belongs on its line but not inside its span. */
type HeadlineLine = { text: string; accent: boolean; tail: string }

/**
 * Punctuation, and nothing else. What it is for is the fallback: the claim
 * reads `Los sueños no tienen *límites*.`, whose third run is a full stop, and
 * a full stop is not a line. It joins the line it was written against instead —
 * outside the accent span, so the teal italic stops at the word it marks.
 */
const PUNCTUATION_ONLY = /^[\s.,;:!?…·"'”»)\]]+$/

/**
 * The written lines of a headline, in order.
 *
 * The grammar is `lib/accent.tsx`'s, read one way: a marked run is a line of
 * its own. `Los sueños *no tienen límites.* We make it happen.` is three lines,
 * the middle one indented and teal.
 *
 * Two shapes degrade rather than break, and both are real. A headline with NO
 * asterisks is one line, which wraps like any other text and still rises out of
 * its own mask — this is what the hero looks like until `heroHeadline` is
 * filled in. A headline with more than one marked run is more than three lines,
 * alternating; nothing here caps it at three, because a cap would silently drop
 * words Barbara typed.
 */
function headlineLines(headline: string): HeadlineLine[] {
  const lines: HeadlineLine[] = []

  for (const run of splitAccent(headline)) {
    const text = run.text.trim()
    if (!text) continue

    const previous = lines[lines.length - 1]
    if (previous?.accent && !run.accent && PUNCTUATION_ONLY.test(text)) {
      previous.tail += text
      continue
    }

    lines.push({ text, accent: run.accent, tail: '' })
  }

  return lines
}

/**
 * Takes the headline's final full stop away, because the dot is standing in for
 * it: `Los sueños *no tienen límites.* We make it happen.` is set as "We make it
 * happen" with the circle after it, and never as "happen." with a circle after
 * the stop. D1 is explicit that the two are never both shown.
 *
 * ONLY THE FINAL ONE, and only a full stop. The stop inside the accented run
 * above is Barbara's sentence break and is left alone — the dot closes the
 * headline, not every sentence in it. A headline ending in "?" or "!" keeps its
 * mark, because a circle after it is not the same punctuation twice; an
 * ellipsis is left alone for the same reason, which is what the "not two stops"
 * test is for.
 *
 * The stop can be in either half of the last line: `… *límites*.` puts it in
 * `tail` (see `PUNCTUATION_ONLY`) and `… happen.` puts it at the end of `text`.
 * Mutates, which is safe because `headlineLines` built these objects a moment
 * ago and nothing else has seen them.
 */
function dropFinalStop(lines: HeadlineLine[]): HeadlineLine[] {
  const last = lines[lines.length - 1]
  if (!last) return lines

  const end = last.tail || last.text
  if (end.endsWith('.') && !end.endsWith('..')) {
    if (last.tail) last.tail = last.tail.slice(0, -1)
    else last.text = last.text.slice(0, -1)
  }

  return lines
}

/**
 * The last line split in two: everything up to its final word, and that word.
 *
 * The word is what the dot is glued to — see `DOT_CLASS`. Measured from the
 * last space rather than by splitting on whitespace and re-joining, so a
 * headline with a double space in it comes back out with it.
 */
function splitFinalWord(text: string): [string, string] {
  const start = text.search(/\S+$/)
  return start > 0 ? [text.slice(0, start), text.slice(start)] : ['', text]
}

export default function HeroText({
  label,
  headline,
  intro,
  cta,
  showDot = false,
  tone = 'ink',
}: {
  /** The top line, in tracked caps. Null means the hero has no label. */
  label?: string | null
  /** The headline, in the asterisk grammar — see `headlineLines`. */
  headline: string
  intro: ReactNode
  /** The CTA link itself. The <p> around it belongs to the stack, so it is here. */
  cta: ReactNode
  /** The hero's `bare` and `overlay` states — see `DOT_CLASS`. */
  showDot?: boolean
  /** Which ground this is read on — see `TONE`. */
  tone?: keyof typeof TONE
}) {
  const shouldReduceMotion = useReducedMotion() ?? false
  const stackRef = useRef<HTMLDivElement>(null)

  // The dot stands in for the final full stop, so whether there is a dot
  // changes the words themselves — see `dropFinalStop`.
  const lines = useMemo(() => {
    const written = headlineLines(headline)
    return showDot ? dropFinalStop(written) : written
  }, [headline, showDot])
  const { ground, ...colour } = TONE[tone]

  // ── THE EXIT ──────────────────────────────────────────────────────────────
  // The hero's own height, times `FADE_SHARE`. Zero means "not measured yet",
  // which the range below reads as "do not fade": the hero is the first thing
  // in the document, so `scrollY` is the hero's own progress in pixels and a
  // range of [0, 0] would put the type at zero opacity the instant the page
  // moved at all.
  const [fadeEnd, setFadeEnd] = useState(0)
  const { scrollY } = useScroll()

  // Collapsed to [1, 1] under reduced motion rather than branched around it:
  // `useReducedMotion()` is null on the server and a real answer on the
  // client's first render, so a branch that changes the style attribute is the
  // hydration mismatch documented in the file comment. Both branches render
  // `opacity: 1` at rest, which is what the server emits.
  const exitFade = useTransform(
    scrollY,
    [0, fadeEnd || 1],
    shouldReduceMotion ? [1, 1] : [1, 0],
  )
  const exitPointer = useTransform(exitFade, (value) =>
    value > FADED_OUT ? 'auto' : 'none',
  )

  useEffect(() => {
    // The hero itself. `closest` rather than a prop: the section is `Hero`'s —
    // a Server Component, which cannot hold a ref — and this stack is only ever
    // rendered inside it. `HeroPhoto` is measuring the same box through
    // `useScroll`, which is why the two effects agree without sharing anything.
    const hero = stackRef.current?.closest('section')
    if (!hero) return

    const measure = () => {
      const next = Math.max(1, hero.getBoundingClientRect().height * FADE_SHARE)

      // Sub-pixel churn is not worth a render. Nothing about `fadeEnd` affects
      // layout, so this cannot feed back into the observer below.
      setFadeEnd((previous) => (Math.abs(previous - next) < 1 ? previous : next))
    }

    measure()

    // The hero's height changes on two schedules. In `bands` it is the sum of
    // its parts, so it grows when the media band lays out; in `overlay` and
    // `bare` it is `min-h-svh`, which moves when the viewport does — including
    // when a mobile browser retracts its URL bar, which fires no resize event
    // on some of them. The observer covers the first and most of the second;
    // the listener is there for the orientation change that resizes the window
    // without resizing this box.
    const observer = new ResizeObserver(measure)
    observer.observe(hero)
    window.addEventListener('resize', measure)

    return () => {
      observer.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [])

  // ── THE CURSOR TILT ───────────────────────────────────────────────────────
  // Two springs, always created — hooks cannot be conditional, and that is the
  // lesser reason. The real one is the hydration rule this file keeps running
  // into: both springs start at 0, so the wrapper's style attribute is the same
  // on the server and on every client, and the only thing the touch and
  // reduced-motion branches change is whether anything ever sets them. Nothing
  // about the markup varies.
  const tiltX = useSpring(0, TILT_SPRING)
  const tiltY = useSpring(0, TILT_SPRING)

  useEffect(() => {
    if (shouldReduceMotion) return
    if (!window.matchMedia(DESKTOP_POINTER).matches) return

    // The hero, not the stack: the brief measures the cursor against the hero,
    // and the stack is a different box in each of the three states.
    const hero = stackRef.current?.closest('section')
    if (!hero) return

    const flat = () => {
      tiltX.set(0)
      tiltY.set(0)
    }

    const follow = (event: PointerEvent) => {
      // A touch laptop passes the media query above, so the event has the last
      // word on what is doing the pointing. A pen is excluded with it: this is
      // a cursor effect, and a stylus has no hover to lean towards.
      if (event.pointerType !== 'mouse') return flat()

      const rect = hero.getBoundingClientRect()
      if (!rect.width || !rect.height) return

      // -1 at the left/top edge, +1 at the right/bottom, clamped: `pointermove`
      // fires for the hero's own box, but a child could overhang it.
      const x = axis((event.clientX - rect.left) / rect.width)
      const y = axis((event.clientY - rect.top) / rect.height)

      // TOWARDS the cursor, which fixes both signs. CSS rotates about +x so
      // that the bottom edge comes toward the viewer, and about +y so that the
      // right edge goes away from it: so the corner nearest the cursor is
      // lifted by `rotateX` of the same sign as y, and `rotateY` of the
      // opposite sign to x. Get either backwards and the block leans away
      // instead, which looks identical in a still and wrong in the hand.
      tiltX.set(y * TILT_MAX)
      tiltY.set(-x * TILT_MAX)
    }

    hero.addEventListener('pointermove', follow)
    // `pointerleave` rather than `pointerout`, which also fires on the way into
    // a child — the headline, the button — and would flatten the tilt as the
    // cursor crossed the type it is tilting.
    hero.addEventListener('pointerleave', flat)

    return () => {
      hero.removeEventListener('pointermove', follow)
      hero.removeEventListener('pointerleave', flat)
      flat()
    }
  }, [shouldReduceMotion, tiltX, tiltY])

  return (
    <>
      <RevealFallback />

      {/* THE TILT, AND WHY IT IS THE OUTERMOST BOX.
          A wrapper, as the brief asks, and its own element for the same reason
          the exit below is: it writes `transform`, the lines inside write
          `transform`, and one element cannot hold both.

          It is the full content measure, which is the point of it at 3.5°: what
          moves visibly is the left and right EDGES of the block, 31px across
          the hero at 1440. See `TILT_MAX`.

          ── IT HAS TO BE A DIRECT CHILD OF THE PERSPECTIVE ──────────────────
          `Hero` puts `perspective: 1200px` on the box around this one, so the
          vanishing point is the centre of the type rather than of a full-bleed
          section. And `perspective` applies to an element's CHILDREN, not to
          its descendants — one box in between and it does nothing at all. That
          is not a stylistic note: with the exit box outside this one, as it was
          first built, every `rotateY` resolved flat. The lines still tilted,
          the matrix still read as a rotation, and the only visible difference
          was a sub-pixel cosine squeeze — the left edge moved 0.96px instead of
          the 31px asked for. Nesting is load-bearing here; do not put anything
          between this and the box `Hero` sets the perspective on.

          `data-tilt` is not a hook for styling — it is how the reduced-motion
          rule in `globals.css` clears a tilt that was already on screen when
          the preference was flipped, which `useReducedMotion` cannot see.

          Nothing inside it moves in 3D, so no `transform-style` is needed: the
          lines' own `translateY`/`rotate` are flat transforms at z=0, which a
          perspective leaves exactly where they are. */}
      <motion.div data-tilt="" style={{ rotateX: tiltX, rotateY: tiltY }}>
        {/* THE EXIT, AND WHY IT IS ITS OWN BOX.
            The entrance is variant-driven and the exit is scroll-driven, and
            both write `opacity` — on one element the second would overwrite the
            first mid-reveal. So this box owns the departure and the box inside
            it owns the arrival, and neither has to know about the other.

            Server-rendered at `opacity: 1` — the MotionValue's value at
            `scrollY: 0` — so this is also the box that is correct with no
            JavaScript. */}
        <motion.div
          ref={stackRef}
          style={{ opacity: exitFade, pointerEvents: exitPointer }}
        >
          <motion.div data-reveal="" initial="hidden" animate="shown">
            {label && (
              <motion.p
                variants={fadeUp(shouldReduceMotion, HEAD_START - LABEL_LEAD)}
                className={`${LABEL_CLASS} ${colour.label}`}
              >
                {label}
              </motion.p>
            )}

            {/* The lines are flex items so their negative margins cannot
                collapse: between block siblings the browser takes the single
                most negative margin rather than the sum, and the first one
                would collapse through the heading itself and drag the whole
                stack up. */}
            <motion.h1
              // ── THE NO-JAVASCRIPT BUG THIS ATTRIBUTE FIXES ───────────────
              // Motion server-renders `opacity: 0` on anything carrying
              // variants, and `RevealFallback`'s <noscript> rule puts that back
              // for `[data-reveal]` and its DIRECT children. The lines inside
              // this heading are neither — they are grandchildren — so they are
              // enumerated by their own attributes in both of the two places
              // that list the moving parts: the <noscript> rule in `Reveal` and
              // the `prefers-reduced-motion` rule in `globals.css`.
              //
              // The heading itself keeps its selector even though it no longer
              // carries variants of its own: it costs nothing, and a heading
              // that is invisible with scripting off is the one failure on this
              // page nobody would forgive.
              data-headline=""
              className={`${HEADLINE_CLASS} ${colour.headline} ${label ? 'mt-10' : ''}`}
            >
              {lines.map((written, index) => {
                // THE DOT, AND WHAT IT IS GLUED TO.
                //
                // It closes the headline, so it belongs to the last line and
                // only when the hero is showing one. What it must never do is
                // start a line by itself (see `DOT_CLASS`), so it is always
                // rendered inside one `NOWRAP_CLASS` span together with the
                // text immediately before it — `tail` if the line ends in
                // punctuation that followed an accented run, and otherwise the
                // line's final word, split off by `splitFinalWord`.
                //
                // Both branches put the dot one element away from the words, so
                // there is no case left where it is on its own.
                const dot =
                  showDot && index === lines.length - 1 ? (
                    <span aria-hidden="true" className={DOT_CLASS} />
                  ) : null

                const [lead, glued] =
                  dot && !written.tail
                    ? splitFinalWord(written.text)
                    : [written.text, '']

                // The accent span has to contain the glued word — the teal
                // italic runs to the end of the marked run, and the word is
                // part of it. The nowrap span goes inside it rather than around
                // it, so the accented line itself can still break anywhere.
                const words = (
                  <>
                    {lead}
                    {glued && (
                      <span className={NOWRAP_CLASS}>
                        {glued}
                        {dot}
                      </span>
                    )}
                  </>
                )

                return (
                  <span key={index} className={MASK_CLASS}>
                    <motion.span
                      data-line=""
                      className={`block origin-bottom-left ${written.accent ? INDENT_CLASS : ''}`}
                      variants={line(shouldReduceMotion, index)}
                      // Each line drives itself rather than inheriting from the
                      // heading. Inheriting looked right and was not: a line is
                      // a grandchild (h1 > mask > line), and Chrome's animation
                      // list showed one line animating with no delay while the
                      // others jumped straight to their resting position. The
                      // lines carry their own delays anyway.
                      initial="hidden"
                      animate="shown"
                    >
                      {written.accent ? (
                        <span className={accentClass(ground)}>{words}</span>
                      ) : (
                        words
                      )}
                      {/* Punctuation that followed an accented run: outside the
                          accent span, so the teal italic stops at the word it
                          marks. It takes the dot when it is there — and it
                          cannot be separated from the accent span before it,
                          because there is no break opportunity before
                          punctuation. */}
                      {written.tail && (
                        <span className={NOWRAP_CLASS}>
                          {written.tail}
                          {dot}
                        </span>
                      )}
                    </motion.span>
                  </span>
                )
              })}
            </motion.h1>

            {/* The rule. A div and not an <hr>: it is a drawn line in a
                composition, not a thematic break between two passages, and the
                element that means the second comes with a border this would
                have to turn off. */}
            <motion.div
              aria-hidden="true"
              variants={fadeUp(shouldReduceMotion, tailDelay(lines.length))}
              className={`mt-10 h-px w-full ${colour.rule}`}
            />

            {/* `data-reveal` on a box that animates nothing, and it is not
                decoration: the two children below are what move, and the
                <noscript> rule reaches `[data-reveal] > *`. Without it they
                would be the one pair of blocks on the page that stayed at
                `opacity: 0` with scripting off. A `motion.div` for the same
                kind of reason — variants propagate through motion components
                and stop at a plain one, so a bare <div> here would leave both
                children waiting for a state that never arrived. */}
            <motion.div
              data-reveal=""
              className="mt-6 flex flex-col gap-6 md:flex-row md:items-end md:justify-between md:gap-10"
            >
              <motion.p
                variants={fadeUp(shouldReduceMotion, tailDelay(lines.length))}
                className={`${INTRO_CLASS} ${colour.intro}`}
              >
                {intro}
              </motion.p>

              {/* The CTA's wrapper, and the only thing that fades it. The
                  button inside is never given an opacity of its own, and never
                  a tilt: the whole stack leans together, through the one
                  wrapper above. */}
              <motion.p
                variants={fadeUp(shouldReduceMotion, tailDelay(lines.length, 1))}
                className="shrink-0"
              >
                {cta}
              </motion.p>
            </motion.div>
          </motion.div>
        </motion.div>
      </motion.div>
    </>
  )
}
