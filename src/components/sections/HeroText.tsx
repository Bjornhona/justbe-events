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

import { DURATION, EASE, RevealFallback } from '@/components/Reveal'
import { measureLines, toSegments, type Line, type Segment } from '@/lib/lines'

/**
 * The hero's text stack, and the one piece of bespoke motion on the site.
 *
 * `Reveal` fades a block in as a single element, which is right everywhere
 * else and wrong here: the headline is the page, and four lines arriving one
 * after another is the difference between a page that opens and a page that
 * appears. So this component owns the sequence, and `Reveal` is left generic.
 *
 * ── THE SEQUENCE, ON LOAD, ONCE ───────────────────────────────────────────
 *   t=0.20   line 1 rises out of its mask and straightens from a 2° tilt,
 *            over 1.1s, then one line every 120ms
 *   t=1.29   lead and CTA fade up 16px, as the last line is landing
 *   t=1.66   the last of four lines lands
 *   t=1.84   done
 *
 * The line is 1.1s and the gap 120ms because `docs/nocturne.md` now names both;
 * they were 0.7s and 80ms, tuned against an older brief that set a 1.4s budget
 * for the whole entrance instead. The slower line is the point of the change —
 * at 1.1s a 120px Didone arrives rather than appears — and the 1.8s it costs is
 * spent on something nobody is waiting for: the headline is legible from the
 * first frame it clears the mask, which is well before it lands.
 *
 * The tail still overlaps rather than queues, for the reason it always did —
 * two blocks appearing after everything has stopped read as an afterthought —
 * and it still starts when the final line is two thirds of the way home, which
 * is what `TAIL_OVERLAP` is a fraction of now.
 *
 * The dot has no step of its own: it is the last box on the last line, so it
 * rises out of that line's mask with the words beside it.
 *
 * ── AND THEN IT LEAVES ────────────────────────────────────────────────────
 * The whole stack fades out as the hero scrolls away, so that nothing is
 * sliding under the header while it is still being read. That is scroll-linked
 * rather than a reveal, which `Reveal` asks to be justified: a reveal happens
 * once on arrival, and this is the departure. It is driven from the stack's own
 * measured distance to the header — see `FADE_SHARE` — rather than from a
 * fraction of the section, because the stack sits at the foot of the band in
 * `overlay`, in the middle of it in `bare` and below a 70svh band in `bands`,
 * and one fraction cannot be right for all three.
 *
 * Lines only — no word or character effect. At 120px a per-character stagger
 * reads as a cheap text-animation preset, and splitting a Spanish string into
 * characters breaks the diacritics in "cuándo"/"dónde"/"quién" the moment the
 * source is not NFC-normalised. `lib/lines.ts` splits on whitespace for the
 * same reason.
 *
 * ── WHY THIS IS A CLIENT COMPONENT THAT OWNS ITS MARKUP ───────────────────
 * The line count is a layout result, so it is only knowable in the browser —
 * and the lead and the CTA cannot be timed without it. Their delay is derived
 * from the measured number of lines, which means one component has to hold all
 * four blocks. `Hero` keeps the copy, the link and the section; the classes
 * that belong to the animated stack live here.
 *
 * Nothing extra is shipped by this: the whole stack already crossed a client
 * boundary, because `Reveal` wrapped it.
 *
 * ── SSR, AND WHY THERE IS NO FLASH ────────────────────────────────────────
 * The server renders the real headline: one <h1>, the full string, the accent
 * span where the translator put it, final size and measure. No per-word
 * wrappers, nothing for a crawler or a screen reader to reassemble.
 *
 * It is server-rendered at `opacity: 0`, which is the same deal every section
 * on this site already makes — the alternative is worse. Markup paints the
 * moment it streams, long before hydration, so text that is visible in the SSR
 * HTML and then split and pushed down to `y: 110%` would visibly blink out.
 * Hidden-then-revealed is the only order that has no flash in it. The two
 * escape hatches `Reveal` documents cover the cases where the reveal never
 * runs: `RevealFallback` for no JS, and the `prefers-reduced-motion` rule in
 * `globals.css` for a preference flipped mid-session.
 *
 * The swap from one <h1> of text to per-line masks happens while the heading is
 * still at `opacity: 0`, and is measured to land in exactly the same place —
 * see the mask classes below. The heading's own fade is `duration: 0` for the
 * same reason: it has nothing to fade, the masks are still holding every line.
 *
 * ── THE FONT COMES FIRST ──────────────────────────────────────────────────
 * Nothing is measured until Bodoni Moda itself has settled: breaks taken in
 * the metric-adjusted fallback are not the same breaks, and once frozen into a
 * mask they are wrong for good. That matters more with a Didone than it did
 * with Clash Display, because the gap between the face and its fallback is
 * wider: Bodoni's zero is 0.62em against Arial's 0.56em, so the fallback sets
 * the same string noticeably shorter and rags it differently. See
 * `whenHeadlineFaceLoaded` and `FONT_TIMEOUT`, which together guarantee that
 * the only breaks this component freezes are ones it measured in the face the
 * heading is actually read in.
 *
 * ── REDUCED MOTION ────────────────────────────────────────────────────────
 * Not splitting at all: the heading renders as the plain <h1> it was
 * server-rendered as, and the stack lands on its resting state on mount with
 * `duration: 0`. As in `Reveal`, the `hidden` variants are byte-identical
 * across both branches — varying `initial` by the hook is a hydration mismatch
 * that React refuses to patch up, and leaves the hero invisible forever. That
 * bug is documented at length in `Reveal`; it applies here unchanged.
 */

/**
 * How long one line takes to rise out of its mask, in seconds.
 *
 * Local rather than `Reveal`'s exported `DURATION`, which it used to borrow:
 * that 0.7s is the whole site's reveal — every section, every card — and the
 * hero's line is now 1.1s. Sharing the constant would have meant slowing all of
 * them down to change this one. The EASING is still shared, and should be: the
 * curve is the house style, the duration is per gesture.
 */
const LINE_DURATION = 1.1

/** 120ms between lines. Enough to read as a sequence, not as a delay. */
const LINE_STAGGER = 0.12

/** A beat before the first line rises, so the page is still rather than busy
 *  at the moment it arrives. */
const HEAD_START = 0.2

/**
 * The tilt each line straightens out of, in degrees, about its own bottom-left
 * corner — so a line pivots up from where it starts being read.
 *
 * Two degrees is the largest angle that is unmistakably deliberate and still
 * cannot clip, and the clip is the thing to check if it is ever raised. The
 * mask is 1.6em tall and holds a 1.53em content box, so there is only 0.035em
 * of slack above the ink; a 2° rotation lifts a point W from the pivot by
 * 0.035·W, which at the 1104px measure is 38px against 4px of slack. What
 * saves it is that the tilt and the rise are one transition and decay
 * together: at eased progress p the line is still 1.76em·(1−p) down the mask
 * and the far end is only 0.035·W·(1−p) up, and
 *
 *   211px·(1 − p)  −  38px·(1 − p)  +  4px  >  0   for every p
 *
 * so the ink never reaches the top edge. The margin is the ratio of those two
 * numbers, 5.5:1, which is why 2° is comfortable and 10° would not be.
 *
 * Positive, so the far end starts LOW and swings up — the same direction as the
 * rise, rather than against it.
 */
const TILT = 2

/**
 * When the lead and the CTA start, as a fraction of the last line's own travel,
 * and how long they take once they do.
 *
 * A fraction rather than the flat 0.45s it used to be, because the line's
 * duration is now a number the brief sets and this has to follow it: two thirds
 * of 1.1s is 0.73s, where two thirds of the old 0.7s was 0.47s. Written as the
 * ratio, the relationship the sequence is built on — "the tail starts when the
 * final line is two thirds of the way home" — survives the next change to
 * `LINE_DURATION` instead of quietly becoming a different sequence.
 */
const TAIL_OVERLAP = 2 / 3
const TAIL_DURATION = 0.55

/** How far the lead and the CTA rise as they fade in. */
const TAIL_RISE = 16

/**
 * How much of the scroll THROUGH THE HERO is spent fading out.
 *
 * It used to be a share of a different distance: the stack's own travel to the
 * underside of the fixed header, measured per state, on the brief that the type
 * had to be gone "before it reaches the header". The brief now names the
 * photograph's parallax and the type's fade as one scroll-linked pair — 70% of
 * the hero's own height, against the photograph's 100% of it — so they are
 * measured against the same thing, and the hero's height is the only number
 * either of them needs.
 *
 * That is a LONGER fade than the old rule gave, not a shorter one, and the
 * difference is worth stating because it changes what happens under the header.
 * The old distance was state- and copy-dependent, which is what made it short:
 * in `overlay` the stack is anchored to the foot of the band, so how far it is
 * from the header depends on how tall it is. Measured at 1440x900 with the
 * two-line claim that is in the Studio today, its top edge sits 397px down, so
 * it reached the header after 325px of scroll and three quarters of that faded
 * it over 244px; a four-line headline is some 660px tall, which starts it 160px
 * down and faded it over 66px — gone almost before the page had moved.
 *
 * At 70% of a 900px hero it is 630px in every state and for every headline, so
 * the type now goes under the header while it is still partly there: at about
 * 48% opacity for today's claim, and 86% for a four-line one.
 *
 * What makes that acceptable is the header S1 built: `--color-paper` at 75%
 * over a 12px blur, which diffuses what goes under it rather than letting it
 * collide with the labels. A transparent header would make this the wrong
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
 * 2.5° is small enough that it is never caught being an effect — at the 1104px
 * measure it moves the far end of a line by about 24px of projected depth, which
 * reads as the block turning rather than as the type sliding. The ceiling is
 * also what keeps the CTA honest: the brief asks for a button that is easy to
 * click while tilted, and at this angle its hit box is within a couple of
 * pixels of where it is drawn.
 */
const TILT_MAX = 2.5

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
 * How long to wait for Bodoni Moda before giving up on the split entirely.
 *
 * The measurement has to happen in the face the heading will be read in.
 * `next/font` preloads the woff2 and `adjustFontFallback` keeps the fallback
 * metrically close, but close is not the same, and `display: swap` means the
 * fallback is what is on screen until the file lands. Measured when the face
 * was Clash Display: with a cold cache and the woff2 held back, the tagline
 * ragged to FIVE lines in adjusted Arial and four in the real face. Split early
 * and the reveal plays on breaks that are wrong, then snaps when the real face
 * arrives.
 *
 * So this is not a "measure with whatever we have" timeout. If the face has not
 * settled by now, the heading is revealed WITHOUT being split — one fade, no
 * masks, no frozen breaks — and it stays that way. The only line breaks this
 * component ever freezes are ones it measured in the real face.
 *
 * 2.5s because the thing it is really guarding against is a woff2 that never
 * arrives at all. The latin cut is 15KB and preloaded, so on any working
 * connection it wins this race long before hydration; a hero that waits is
 * better than a hero that lies, and a hero that fades in whole is better than
 * one that never appears.
 */
const FONT_TIMEOUT = 2500

/**
 * Everything about the headline EXCEPT its colour. Kept in a constant because
 * the probe in `lib/lines.ts` is measured with it, and the measurement is only
 * valid if the probe carries the same box the real heading has.
 *
 * Colour is appended per `tone` rather than living in here, and it is safe to
 * vary: `color` changes no metric the splitter reads. What would NOT be safe is
 * varying the size, the family, the tracking or the measure between the probe
 * and the heading — so if a tone ever needs more than a colour, it has to go
 * through `headlineClass` below and into the probe with it, not be bolted onto
 * the <h1> afterwards.
 */
const HEADLINE_CLASS =
  'font-display text-hero text-center text-balance md:text-left'

const LEAD_CLASS =
  'text-body mx-auto mt-8 max-w-[46ch] text-center md:mx-0 md:text-left'

/**
 * The two grounds this stack is read on.
 *
 * `ink` is the original: ink on paper, with the lead dropped to `ink-muted`.
 * `paper` is the hero's `overlay` state — type on a photograph, over the scrim
 * `Hero` paints. The lead stays at full `text-paper` rather than the `/70` that
 * `Section` recommends for secondary copy on a dark band, because this ground
 * is a photograph rather than a flat colour: 70% of paper over a frame that
 * happens to be pale is not the 7.79:1 that calculation assumes, and the lead
 * is the one line that has to survive whatever Barbara uploads.
 *
 * `ink` needs no `dark:` — both of its tokens are roles and both invert with
 * the page. `paper` carries one, and `Hero` explains it at length where the
 * scrim is painted: the photograph and its scrim hold still across the two
 * themes, so the light colour on them is `paper` on the light theme and `ink`
 * on the dark one. The two entries below therefore converge in dark mode, which
 * is correct and not a mistake to tidy up: one is light type on a photograph
 * and the other is the page's own ink, and in dark mode those are the same
 * colour.
 */
const TONE = {
  ink: { headline: 'text-ink', lead: 'text-ink-muted' },
  paper: {
    headline: 'text-paper dark:text-ink',
    lead: 'text-paper dark:text-ink',
  },
} as const

/**
 * The mask. `overflow-hidden` is the whole effect — the line is clipped to its
 * own box and rises into it.
 *
 * `leading-[1.6]` with the negative margin is not a style choice, it is what
 * keeps the clip off the glyphs, and the numbers are the FACE's, so they moved
 * when the face did. Bodoni Moda's content box is 1.53em — ascent 1.13 plus
 * descent 0.40, measured in the browser off the real woff2 — against Clash
 * Display's 1.14em. `--text-hero` sets a line height of 1.02, far tighter than
 * that, so the content box hangs well out of the line box at each end and a
 * 1.2em mask would now cut the type in half.
 *
 * Each line gets a 1.6em box instead, which contains the whole 1.53em content
 * box with 0.035em of half-leading to spare at each end, and 0.29em comes back
 * off the top and the bottom ((1.6 - 1.02) / 2) so the line still occupies
 * exactly 1.02em. The rule is the same one the old numbers followed: the box
 * contains the font's content box, not merely its worst observed ink, so no
 * word of new copy can reach past it. For the record the worst Spanish ink is
 * 1.24em — "Á" inks 0.977em above the baseline and "ÑgjpqyÁ" 0.264em below —
 * which the content box clears by 0.29em.
 *
 * The same trick horizontally, with 0.25em, which is up from 0.06em and up for
 * a reason the accent introduced: a stretched flex item's content width is
 * unchanged by padding plus matching negative margin, so the measured line
 * still fits, and the clip edge moves outside the side bearings. The widest
 * overhang in the roman is 0.068em; in the ITALIC that `withAccent` now sets
 * the starred word in, Bodoni's swung "f" reaches 0.195em to the left of its
 * advance and 0.142em to the right of it. Add the 0.03em that `--text-hero`'s
 * negative tracking takes off the end of the box and the worst case is 0.21em,
 * so 0.25em clears it. A starred word ending in that letter at the end of a
 * line is exactly the case this stops clipping.
 *
 * The taller box costs the hidden state nothing, because `y: 110%` is a
 * percentage of the line's own box and grows with it: a hidden line sits
 * 1.76em down with its ink starting 0.19em below that, well clear of a clip
 * edge at 1.6em.
 */
const MASK_CLASS =
  'block overflow-hidden leading-[1.6] my-[-0.29em] px-[0.25em] mx-[-0.25em]'

/**
 * The heading when it is NOT split — a measurement we could not trust, a face
 * that never settled, reduced motion — and `fade(true, 0)` when it is, where it
 * has nothing to fade because the masks are still holding every line.
 *
 * Opacity only, with no rise: the heading is the thing the lines are moving
 * inside, and moving it as well would be two directions at once.
 */
const fade = (instant: boolean, delay: number): Variants => ({
  hidden: { opacity: 0 },
  shown: {
    opacity: 1,
    transition: instant ? { duration: 0 } : { duration: DURATION, ease: EASE, delay },
  },
})

/**
 * The lead and the CTA: a fade with a 16px rise under it.
 *
 * This used to be the bare fade above, on the argument that the lines were the
 * movement and a second direction would compete with them. The sequence is what
 * changed, not the argument: the tail now starts while the last line is still
 * landing, and two blocks appearing with no movement in the middle of a stack
 * that is moving read as a pop rather than as the end of the same gesture. 16px
 * is a sixth of what a line travels, so it follows the lines rather than
 * answering them.
 *
 * The CTA's <p> is the wrapper the brief asks for: the button itself is never
 * touched, so its own hover sweep, press and focus ring are unaffected and it
 * stays clickable for as long as it is on screen.
 */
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
 * with no delay at all instead of four at 200/280/360/440ms. Verified both ways
 * through the Animation domain.
 */
const line = (instant: boolean, index: number): Variants => ({
  hidden: { y: '110%', rotate: TILT },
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

/** When the lead and the CTA start: as the last line is landing, not after it.
 *  See the sequence in the file comment. */
const tailDelay = (lineCount: number) =>
  HEAD_START +
  Math.max(0, lineCount - 1) * LINE_STAGGER +
  TAIL_OVERLAP * LINE_DURATION

/**
 * The heading's content width in CSS pixels — the measure the probe is laid out
 * at, and the number the frozen line breaks are only valid for.
 *
 * NOT `getBoundingClientRect().width`, which this used to read. That returns the
 * TRANSFORMED box, and the stack now sits inside a wrapper that rotates it on
 * two axes under the cursor: at 2.5° of `rotateY` through a 1200px perspective
 * the heading's rect is reported about 0.1% narrow and its word boxes are
 * reported at tops that differ by several pixels across a single line, which is
 * the thing `measureLines` groups by. A tilt mid-resize would have re-split the
 * heading onto line breaks the browser never made — hence the brief's rule that
 * the measurement must not be affected by the tilt, and hence two defences
 * rather than one: the probe is mounted outside the wrapper, and the width it is
 * given comes from here.
 *
 * `getComputedStyle().width` is the used value — fractional, which the splitter
 * needs (half a pixel moves the last word of a line at display size), and
 * resolved from layout, which no transform touches. It is `auto` only on an
 * element that is not being rendered, which `parseFloat` turns into NaN and this
 * reports as 0: "not measurable yet", the same answer the old zero-width test
 * gave.
 */
function layoutWidth(element: HTMLElement) {
  const width = parseFloat(getComputedStyle(element).width)
  return Number.isFinite(width) ? width : 0
}

/**
 * Is the heading, right now, being drawn in a webfont that has actually
 * loaded? Two conditions, and both are load-bearing.
 *
 * NOT `document.fonts.ready`, which is what this used to await. `ready` means
 * "no font loads are pending", and that is trivially true before the stylesheet
 * has been parsed and the woff2 requested. Measured on one cold load:
 * `fonts.status` reads `loaded` at t=319ms and `loading` at t=859ms.
 *
 * NOT `fonts.check()` on its own either. In that same pre-stylesheet window the
 * heading computes to the UA default — measured: `font-family: Times` at
 * t=854ms on a throttled load — and `check()` says yes to Times, because a
 * system font genuinely is available. Hence the first condition: the family has
 * to be one of the faces this document declares. A face Next generated is
 * declared; Times is not.
 *
 * Consequence worth knowing: if `--font-display` is ever pointed at a system
 * stack, this never becomes true and the heading reveals whole instead of line
 * by line. That is the safe direction to fail, but it is the line to change.
 */
function headlineFaceLoaded(headline: HTMLElement) {
  const fonts = document.fonts
  if (!fonts) return false

  const { family, shorthand } = headlineFont(headline)

  let declared = false
  fonts.forEach((face) => {
    if (face.family === family) declared = true
  })
  if (!declared) return false

  try {
    return fonts.check(shorthand)
  } catch {
    return false
  }
}

/**
 * The heading's first font family, in the two shapes the Font Loading API
 * wants it: quoted as the computed value had it, for the `check()`/`load()`
 * shorthand — "Bodoni Moda" has a space in it and has to stay quoted, as did
 * the fallback Next generates beside it — and bare, for comparing against
 * `FontFace.family`, which is never quoted.
 */
function headlineFont(headline: HTMLElement) {
  const style = getComputedStyle(headline)
  const first = style.fontFamily.split(',')[0].trim()

  return {
    family: first.replace(/^["']|["']$/g, ''),
    shorthand: `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${first}`,
  }
}

/**
 * Resolves when the heading's face is loaded. Never resolves if it never loads
 * — FONT_TIMEOUT is what bounds the wait, and reveals the heading whole.
 *
 * `fonts.load()` is in here to start the face if nothing else has, for the same
 * reason `status` cannot be trusted; `loadingdone` and `ready` are both watched
 * because either can be the one that fires for the face we care about.
 */
function whenHeadlineFaceLoaded(headline: HTMLElement, signal: AbortSignal) {
  return new Promise<void>((resolve) => {
    const fonts = document.fonts
    if (!fonts) return resolve()

    const check = () => {
      if (signal.aborted || !headlineFaceLoaded(headline)) return
      resolve()
    }

    if (headlineFaceLoaded(headline)) return resolve()

    fonts.addEventListener('loadingdone', check, { signal })
    fonts.ready.then(check)

    try {
      fonts.load(headlineFont(headline).shorthand).then(check, check)
    } catch {
      // An unparseable shorthand just means we wait on the events instead.
    }
  })
}

type Split =
  /** Before the measurement: the heading as the server rendered it. */
  | { kind: 'pending' }
  /** Measured. `instant` re-renders lines at rest, for a re-split after the reveal. */
  | { kind: 'lines'; lines: Line[]; instant: boolean }
  /**
   * Revealed without being split: a measurement we could not trust, or a face
   * that had not settled in time. The heading fades in as one block, and keeps
   * the browser's own live line breaks rather than any frozen ones.
   */
  | { kind: 'whole' }

/**
 * The dot. One filled circle that closes the headline the way a full stop
 * would — because that is what it is doing: it is the last thing on the last
 * line, sitting on the same baseline as the word before it.
 *
 * It belongs to the hero's no-media state and nothing else — with a video or an
 * image above the type there is already something to look at, and `Hero` passes
 * `showDot` accordingly.
 *
 * ── IT IS PART OF THE SENTENCE, NOT A LAYER OVER IT ───────────────────────
 * This used to be absolutely positioned at the right edge of the measure,
 * which put it in whatever space the last line happened to leave: at the
 * container's edge rather than after the final word, and floating at the
 * baseline of a line it was not next to. Now it goes through the splitter as
 * an atom (see `Segment` in `lib/lines.ts`) — one more box in the line the
 * browser is breaking. Three things follow, and all three are the point:
 *
 *   - The browser knows its width before it decides where the last line ends,
 *     so the dot can never overlap the text and never needs room reserved.
 *   - It lands immediately after the last word, wherever that falls.
 *   - `inline-block` with no content puts its bottom margin edge on the text
 *     baseline, so it sits on the baseline exactly, with no vertical nudging.
 *
 * ── GEOMETRY, MEASURED OFF THE FACE ───────────────────────────────────────
 * `text-hero` on the dot itself, so every `em` is a fraction of the headline's
 * own clamped size and the circle tracks the type from 52px to 120px without a
 * second clamp. Both numbers are properties of the display face, so both were
 * re-measured when it changed — Bodoni Moda at 400, read with `TextMetrics` in
 * the browser rather than guessed:
 *
 *   0.47em   the x-height. 'x' inks to 0.460em and the round 'o' to 0.4695em —
 *            a circle is a round glyph, so it takes the overshoot and matches
 *            the lowercase it sits beside. Clash Display's was 0.50em; a Didone
 *            has the smaller x-height of the two, and the dot shrank with it.
 *   0.25em   one space. The face's space advance is 0.250em, against Clash's
 *            0.195em. It is a margin rather than a real space on purpose: a
 *            space is a break opportunity, and the dot would be free to wrap
 *            onto a line of its own. `toWords` clears the preceding word's own
 *            `spaceAfter` for the same reason.
 */
const DOT_CLASS =
  'bg-jb-500 text-hero ml-[0.25em] inline-block size-[0.47em] rounded-full align-baseline'

/** The dot as the splitter sees it: an element, no text. */
const DOT_SEGMENT: Segment = {
  text: '',
  tag: 'span',
  className: DOT_CLASS,
  atom: true,
}

/** The dot as the unsplit headline renders it — same element, same classes. */
const Dot = () => <span aria-hidden="true" className={DOT_CLASS} />

export default function HeroText({
  tagline,
  lead,
  cta,
  showDot = false,
  tone = 'ink',
}: {
  /** Rich text: `t.rich('tagline', …)`, accent span included. */
  tagline: ReactNode
  lead: ReactNode
  /** The CTA link itself. The <p> around it belongs to the stack, so it is here. */
  cta: ReactNode
  /** The hero's `bare` and `overlay` states — see `DOT_CLASS`. */
  showDot?: boolean
  /** Which ground this is read on — see `TONE`. */
  tone?: keyof typeof TONE
}) {
  const shouldReduceMotion = useReducedMotion() ?? false
  const [split, setSplit] = useState<Split>({ kind: 'pending' })
  const headlineRef = useRef<HTMLHeadingElement>(null)
  const stackRef = useRef<HTMLDivElement>(null)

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
    // its parts, so it grows when the headline splits into lines and when the
    // media band lays out; in `overlay` and `bare` it is `min-h-svh`, which
    // moves when the viewport does — including when a mobile browser retracts
    // its URL bar, which fires no resize event on some of them. The observer
    // covers the first and most of the second; the listener is there for the
    // orientation change that resizes the window without resizing this box.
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

  // Built once per tone and used in BOTH places the heading's classes are
  // needed: on the <h1> and on the probe the splitter measures. They must be
  // the same string — see `HEADLINE_CLASS`.
  const headlineClass = `${HEADLINE_CLASS} ${TONE[tone].headline}`

  // The dot joins the headline as a segment rather than as a React element in
  // the `tagline` prop, and that is a rendering decision, not a style one: a
  // fragment built during render is a new object every render, `useMemo` would
  // miss on every pass, and the effect below — which depends on `segments` and
  // sets state — would remeasure itself in a loop. A module constant appended
  // to the measured array keeps the identity stable.
  const segments = useMemo(() => {
    const measured = toSegments(tagline)
    if (!measured || !showDot) return measured
    return [...measured, DOT_SEGMENT]
  }, [tagline, showDot])

  useEffect(() => {
    // Rich text this cannot take apart (`segments` null) is not a state to
    // record: there is nothing to measure and nothing to wait for, and `ready`
    // below reads it straight off the props.
    if (shouldReduceMotion || !segments) return

    let cancelled = false
    // The width the current lines were measured at, and whether the reveal has
    // already run. Locals, not state: nothing renders off them, and the effect
    // runs once, so the closure is the right scope.
    let measuredWidth = 0
    let played = false

    const remeasure = () => {
      const headline = headlineRef.current
      // The probe is mounted OUTSIDE the tilt — see `layoutWidth` and the
      // wrapper below. `stackRef`'s box is the one element in this stack that
      // is never transformed and is still the heading's own width.
      const host = stackRef.current
      if (cancelled || !headline || !host) return

      const width = layoutWidth(headline)
      if (width === 0) return
      measuredWidth = width

      const lines = measureLines({
        parent: host,
        width,
        className: headlineClass,
        tag: 'h1',
        segments,
      })

      if (cancelled) return
      if (!lines) {
        setSplit({ kind: 'whole' })
        return
      }

      setSplit({ kind: 'lines', lines, instant: played })
      played = true
    }

    // Measure in the real face, or do not measure at all. See FONT_TIMEOUT.
    let decided = false
    const abort = new AbortController()

    const fontTimer = setTimeout(() => {
      if (decided || cancelled) return
      decided = true
      abort.abort()
      setSplit({ kind: 'whole' })
    }, FONT_TIMEOUT)

    const headline = headlineRef.current
    if (headline) {
      whenHeadlineFaceLoaded(headline, abort.signal).then(() => {
        clearTimeout(fontTimer)
        if (decided || cancelled) return
        decided = true
        remeasure()
      })
    }

    // Frozen lines go stale when the measure changes — a rotated phone, a
    // dragged window — and a line wider than its mask is a clipped line, so
    // they are measured again. This watches the untransformed outer box rather
    // than the heading itself: the same width, with no tilt on it. A height
    // change is reported too — the split is meant to be height-neutral but is
    // only so to within a fraction of a pixel — and the width test below is
    // what stops that becoming a loop.
    //
    // A re-split lands at rest (`instant`), because by then the reveal has
    // played. Resizing *during* the reveal therefore cuts it short — a window
    // being dragged in the first second of a page load, which is a trade worth
    // making for not animating the headline a second time.
    const observer = new ResizeObserver(() => {
      // Zero means no measurement has been taken: either none yet, or the face
      // never settled and the heading was revealed whole. In the second case
      // this must stay zero for good — splitting a heading that is already on
      // screen would snap it into masks in front of the reader.
      if (measuredWidth === 0) return
      const headline = headlineRef.current
      const width = headline ? layoutWidth(headline) : 0
      if (Math.abs(width - measuredWidth) < 0.5) return
      remeasure()
    })
    const host = stackRef.current
    if (host) observer.observe(host)

    return () => {
      cancelled = true
      clearTimeout(fontTimer)
      // Drops the `loadingdone` listener: the face may never load, and the
      // promise waiting on it would otherwise keep this closure alive.
      abort.abort()
      observer.disconnect()
    }
  }, [segments, shouldReduceMotion, headlineClass])

  // Nothing moves until the lines are known, or until we know there will not
  // be any: the whole sequence is timed off the first line, so it cannot start
  // before the split is settled. Under reduced motion, and on rich text that
  // cannot be split, there is nothing to wait for.
  const ready = shouldReduceMotion || !segments || split.kind !== 'pending'
  const lineCount = split.kind === 'lines' ? split.lines.length : 1

  return (
    <>
      <RevealFallback />

      {/* THE EXIT, AND WHY IT IS ITS OWN BOX.
          The entrance is variant-driven and the exit is scroll-driven, and both
          write `opacity` — on one element the second would overwrite the first
          mid-reveal. So this box owns the departure and the box inside it owns
          the arrival, and neither has to know about the other.

          It is also the ONE BOX IN THE STACK THAT IS NEVER TRANSFORMED, and
          that is now a job rather than a coincidence: the tilt is below it, so
          this element's layout box is the stack's true geometry whatever the
          cursor is doing. Two things depend on that — the ResizeObserver that
          watches the measure, and the probe `measureLines` mounts (`relative`
          is what the probe's `position: absolute` resolves against). Do not
          move a transform onto this element.

          Server-rendered at `opacity: 1` — the MotionValue's value at
          `scrollY: 0` — so this is also the box that is correct with no
          JavaScript. */}
      <motion.div
        ref={stackRef}
        className="relative"
        style={{ opacity: exitFade, pointerEvents: exitPointer }}
      >
        {/* THE TILT. A wrapper, as the brief asks, and its own element for the
            same reason the exit is: it writes `transform`, the lines inside
            write `transform`, and one element cannot hold both.

            `data-tilt` is not a hook for styling — it is how the reduced-motion
            rule in `globals.css` clears a tilt that was already on screen when
            the preference was flipped, which `useReducedMotion` cannot see. The
            perspective it is read through belongs to the hero: `Hero` puts
            `perspective: 1200px` on the box around this one, so the vanishing
            point is the centre of the type rather than of a full-bleed section.

            Nothing inside it moves in 3D, so no `transform-style` is needed:
            the lines' own `translateY`/`rotate` are flat transforms at z=0,
            which a perspective leaves exactly where they are. */}
        <motion.div data-tilt="" style={{ rotateX: tiltX, rotateY: tiltY }}>
          <motion.div
            data-reveal=""
            initial="hidden"
            animate={ready ? 'shown' : 'hidden'}
          >
            {/* NO max-width HERE, ON PURPOSE — do not reinstate one.
                A `ch` constraint cannot bind on this element. Bodoni Moda's
                zero glyph is 0.6195em at 400, so at the 1440px hero size (the
                7.5rem cap = 120px) a single `ch` is ~74px: even 14ch computes
                to ~1041px, and anything loose enough to look reasonable in the
                source is wider than the 1104px content box (max-w-6xl 1152px
                less the 48px of px-6) and therefore dead code. The container is
                the measure instead.

                Measured, not assumed: `--text-hero` rags this to four lines at
                1440 in both locales.

                `flex-col` only once it is split, and only to stop the masks'
                negative margins collapsing: between block siblings the browser
                takes the single most negative margin rather than the sum, and
                the first one would collapse through the heading itself and drag
                the whole stack up. Flex items do not collapse margins, so each
                line keeps its own -0.09em top and bottom and the arithmetic
                holds.

                THE `relative` WRAPPER THAT USED TO BE HERE IS GONE. Its whole
                job was to be the probe's parent and the box the ResizeObserver
                watched, and both of those moved out to the untransformed box
                above when the tilt arrived — a wrapper inside the tilt is
                exactly what the measurement must not be read through. The dot
                never needed it: it is inside the heading, riding the last
                line's mask. */}
            <motion.h1
              ref={headlineRef}
              // ── THE NO-JAVASCRIPT BUG THIS ATTRIBUTE FIXES ───────────────
              // The heading carries `variants`, so Motion server-renders
              // `opacity: 0` on it. `RevealFallback`'s <noscript> rule puts
              // that back for `[data-reveal]` and its DIRECT children, and
              // this heading is neither: it is a grandchild, one level under
              // the `relative` wrapper above. With scripting off the headline
              // — the page's whole first impression — stayed at zero, while
              // the lead and the CTA beside it came back.
              //
              // Hence a selector of its own, in both of the two places that
              // list the moving parts: the <noscript> rule in `Reveal` and the
              // `prefers-reduced-motion` rule in `globals.css`. The same
              // reasoning as `[data-line]`, which is a grandchild for the same
              // reason and was already enumerated there — this is the box it
              // lives in, and it was missed.
              data-headline=""
              className={
                split.kind === 'lines'
                  ? `${headlineClass} flex flex-col`
                  : headlineClass
              }
              variants={
                split.kind === 'lines'
                  ? fade(true, 0) // instant: the masks are still holding the lines
                  : fade(shouldReduceMotion, HEAD_START)
              }
            >
              {split.kind === 'lines'
                ? split.lines.map((segments, index) => (
                    <span key={index} className={MASK_CLASS}>
                      <motion.span
                        data-line=""
                        // `origin-bottom-left` is the tilt's pivot, and it is
                        // the reason `TILT`'s clip arithmetic works out: the
                        // end of the line nearest the pivot barely moves, so
                        // the 0.035·W lift is spent entirely on the far end,
                        // where the rise still has 5.5 times more of the mask
                        // to give. Centring the origin would halve the lift
                        // and also pivot about the middle of a full-width
                        // block rather than the middle of the words in it,
                        // which on a short line is a long way from either end
                        // of the type.
                        className="block origin-bottom-left"
                        variants={line(split.instant, index)}
                        // Each line drives itself, rather than inheriting the
                        // variant from the heading. Inheriting looked right
                        // and was not: a line is a grandchild (h1 > mask >
                        // line), and Chrome's animation list showed one line
                        // animating with no delay while the other three jumped
                        // straight to their resting position. The lines carry
                        // their own delays anyway, so they need nothing from
                        // the parent.
                        //
                        // `initial={false}` mounts a line at rest. That is for
                        // a re-split after the reveal: `hidden` would show a
                        // frame of empty masks mid-resize.
                        initial={split.instant ? false : 'hidden'}
                        animate="shown"
                      >
                        {segments.map((segment, segmentIndex) => {
                          if (!segment.tag) return segment.text
                          const Tag = segment.tag
                          return (
                            <Tag key={segmentIndex} className={segment.className}>
                              {segment.text}
                            </Tag>
                          )
                        })}
                      </motion.span>
                    </span>
                  ))
                : // Unsplit — a measurement we could not trust, a face that
                  // never settled, or reduced motion. The dot is written out
                  // here rather than measured in, so it closes the headline in
                  // every one of those states too, and in the server-rendered
                  // markup.
                  <>
                    {tagline}
                    {showDot && <Dot />}
                  </>}
            </motion.h1>

            {/* jb-700, not the jb-500 in the accent above: 500 fails AA at body
                size on paper. `46ch` does bind here, unlike on the h1:
                Satoshi's zero is just as wide (0.683em), but this is 17px type
                rather than 158px, so a ch is ~11.6px and the measure lands at
                ~534px — comfortably inside the 1104px container. */}
            <motion.p
              variants={fadeUp(shouldReduceMotion, tailDelay(lineCount))}
              className={`${LEAD_CLASS} ${TONE[tone].lead}`}
            >
              {lead}
            </motion.p>

            {/* The CTA's wrapper, and the only thing that fades it. The button
                inside is never given an opacity of its own — see `fadeUp`. It
                is not given a tilt of its own either: the whole stack leans
                together, through the one wrapper above. */}
            <motion.p
              variants={fadeUp(shouldReduceMotion, tailDelay(lineCount))}
              className="mt-10 text-center md:text-left"
            >
              {cta}
            </motion.p>
          </motion.div>
        </motion.div>
      </motion.div>
    </>
  )
}
