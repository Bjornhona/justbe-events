'use client'

import { motion, useScroll, useTransform, type Variants } from 'motion/react'
import Image from 'next/image'
import { useEffect, useRef, useState, type RefObject } from 'react'

import { EASE, RevealFallback } from '@/components/Reveal'

/**
 * Client Component. A photograph that uncovers from the bottom up as it enters
 * the screen while the image settles out of a zoom, with two optional extras:
 * a parallax drift behind the page, and a slow zoom on hover.
 *
 * It started as `AboutPhoto`, built for N6, and N4 asked for the same entrance
 * on the project cards — identical direction, identical 1.2s, identical
 * 1.25 → 1. The geometry below is the part worth not writing twice: it is all
 * argument, and a second copy of an argument is a second copy that can drift
 * from the first.
 *
 * ── THREE OR FOUR ELEMENTS, ONE CHANNEL EACH, AND THAT IS DELIBERATE ───────
 * frame (clip-path) › drift (y) › settle (scale) › hover (scale) › the image.
 *
 * The entrance is a timed one-shot, the drift is scroll-linked and the hover is
 * CSS, so no two of them can share an element: `CursorDot` has the measurement
 * showing what happens when one transform channel arrives through `animate` and
 * another through `style` — Motion has to recover the missing start value by
 * reading back a composed matrix, and the first animation of the session comes
 * out wrong. One job per element removes the question rather than answering it.
 *
 * The hover is the one that is NOT Motion. It is a CSS transition on its own
 * wrapper, so it costs no JavaScript, composes with the entrance by nesting
 * rather than by arithmetic, and takes `motion-safe:` for free.
 *
 * ── THE GEOMETRY: WHY THE DRIFT NEVER UNCOVERS AN EDGE ────────────────────
 * The brief asks the zoom to settle at 1, which on an image exactly filling its
 * frame leaves nothing to drift INTO — any translation would show the band
 * through the gap. The hero answers the same problem by never coming below
 * `ZOOM_REST = 1.08`; here the slack is in the BOX instead, which keeps the
 * brief's figure honest: with `drift` on, the image's natural size is a box 112%
 * of the frame's height hung 6% above it, so "scale 1" is the whole of that box
 * and the frame still has 6% of cover at each end.
 *
 * `DRIFT` is then 4% of the box's own height, which is 4.5% of the frame's —
 * inside the 6% at both ends of the travel, with room for the rounding. Without
 * `drift` the box is simply `inset-0`: there is nothing to make room for, and a
 * 112% box would only crop more of the photograph for no reason.
 *
 * The zoom is about the CENTRE (no `origin-bottom` here, unlike the hero): at
 * 1.25 the box overhangs 12.5% at each end, all of it inside a frame that clips,
 * so there is no edge for the origin to protect.
 *
 * ── THE ENTRANCE HAS TO SURVIVE NOT BEING WATCHED ─────────────────────────
 * N4 asks for every photo to be "reliably visible after its entrance, including
 * after a fast scroll and after using the menu link", and that is a real
 * failure mode rather than a worry: the hidden state is `clip-path: inset(100%
 * …)`, which does not dim the photograph, it removes it. A photo that never got
 * its trigger is a blank space for ever.
 *
 * `whileInView` alone cannot promise it. An IntersectionObserver reports
 * THRESHOLD CROSSINGS, so an element that goes from below the viewport to above
 * it between two frames — ratio 0 to ratio 0 — produces no callback at all.
 * `useEnteredOnce` below closes that with a measurement on mount, and the
 * remaining gap is closed by the application rather than by this file: Lenis
 * interpolates every wheel and every menu link across frames, so nothing can
 * teleport past a section while the page is running. What CAN teleport is the
 * initial load of a URL with a `#fragment`, which the browser jumps before any
 * of this mounts — and that is exactly what the mount check catches.
 *
 * ── REDUCED MOTION AND NO JAVASCRIPT ──────────────────────────────────────
 * Three moving parts, three attributes, all of them listed in the reduced-motion
 * block in `globals.css` and in `RevealFallback`'s <noscript>:
 *
 *   data-uncover   the clip, which needs `clip-path: none` — the one entry in
 *                  those lists that is not a transform or an opacity
 *   data-drift     the parallax, `transform: none`
 *   data-settle    the zoom, `transform: none`
 *
 * The hover needs no attribute: it is written `motion-safe:`, so the preference
 * is read by CSS at the point of use, and with no JavaScript a hover transition
 * is simply a hover transition.
 *
 * Motion server-renders the `hidden` variant inline, so with scripting off the
 * markup says `clip-path: inset(100% 0% 0% 0%)` and the photograph is GONE, not
 * dimmed. Both resets are load-bearing, and the <noscript> one is the only thing
 * standing between a visitor with no JavaScript and an empty frame.
 */

/** The brief's figure, shared by the uncover and the zoom: they are one move. */
const ENTRANCE_DURATION = 1.2

/** Where the image settles from. Also the brief's. */
const ZOOM_FROM = 1.25

/**
 * The bleed box and the travel inside it, as percentages. See the geometry note:
 * `BLEED_CLASS` is of the FRAME's height and `DRIFT` is of the BOX's own,
 * because that is the box a percentage `y` resolves against.
 */
const BLEED_CLASS = 'absolute inset-x-0 -top-[6%] h-[112%]'
const DRIFT = 4

/**
 * The hover zoom: N4's 1.04 over 1.4s, in the house easing.
 *
 * `scale-100` is written out rather than left implicit. Transitioning from "no
 * transform" to `scale(1.04)` does animate, but the resting state is then a
 * property the element does not have, which is a difference worth not relying
 * on — and it is what lets `transition-transform` have something to interpolate
 * from on the way back out.
 *
 * `motion-safe:` on the hover half only: the scale is the movement, and the
 * transition that carries it is pointless without it.
 */
const HOVER_CLASS =
  'h-full w-full scale-100 transition-transform duration-[1400ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-safe:group-hover:scale-[1.04]'

/**
 * Bottom to top: `inset()` hides everything when the top inset is 100% — the
 * clip rectangle has collapsed onto the bottom edge — and the visible band then
 * grows UPWARD from that edge as the inset returns to 0. Writing it as the top
 * inset rather than the bottom is what makes the direction right; the bottom
 * inset would uncover downward from the top.
 */
const uncover: Variants = {
  hidden: { clipPath: 'inset(100% 0% 0% 0%)' },
  shown: {
    clipPath: 'inset(0% 0% 0% 0%)',
    transition: { duration: ENTRANCE_DURATION, ease: EASE },
  },
}

const settle: Variants = {
  hidden: { scale: ZOOM_FROM },
  shown: {
    scale: 1,
    transition: { duration: ENTRANCE_DURATION, ease: EASE },
  },
}

/**
 * Whether the frame has ever been on screen — the trigger, and it is this
 * component's own rather than Motion's `whileInView` for the reason in the note
 * above: `whileInView` cannot promise an element that was never observed
 * intersecting, and here that promise is the difference between a photograph and
 * an empty box.
 *
 * Two ways in, one flag:
 *
 *   THE MOUNT CHECK   `bottom <= 0` means the frame is already above the
 *                     viewport, which on a fresh load means the browser jumped
 *                     to a `#fragment` before any of this existed. There is no
 *                     intersection left to wait for, so it is entered at once.
 *                     The entrance then plays out of sight and is finished by
 *                     the time anybody scrolls back up to it.
 *
 *   THE OBSERVER      the ordinary case. `-10% 0px` is `Reveal`'s margin, so a
 *                     photograph arrives on the same line as everything else on
 *                     the page rather than on the single pixel that clips the
 *                     viewport edge.
 *
 * It never goes back to false, so the effect unsubscribes for good on the first
 * entry — `entered` is in the dependency list to make that explicit rather than
 * to re-run anything useful.
 */
function useEnteredOnce(ref: RefObject<HTMLElement | null>): boolean {
  const [entered, setEntered] = useState(false)

  useEffect(() => {
    const node = ref.current
    if (!node || entered) return

    if (node.getBoundingClientRect().bottom <= 0) {
      setEntered(true)
      return
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setEntered(true)
      },
      { rootMargin: '-10% 0px' },
    )

    observer.observe(node)

    return () => observer.disconnect()
  }, [ref, entered])

  return entered
}

export default function UncoverPhoto({
  src,
  alt = '',
  width,
  height,
  sizes,
  className,
  drift = false,
  hover = false,
}: {
  src: string
  /**
   * Empty by default, and that is the common case rather than an oversight: on
   * both of this component's call sites the words beside the photograph are the
   * content, so a description here would have a screen reader read the thing
   * twice. An empty `alt` with `aria-hidden` takes it out of the tree entirely
   * instead of announcing an unlabelled graphic.
   */
  alt?: string
  width: number
  height: number
  sizes: string
  /** The frame's own box — the caller owns the aspect ratio and the width. */
  className?: string
  /** Lag the page inside the frame. Needs the bleed box; see the geometry note. */
  drift?: boolean
  /** Zoom to 1.04 on hover. Requires a `group` ancestor. */
  hover?: boolean
}) {
  const frameRef = useRef<HTMLDivElement>(null)
  const entered = useEnteredOnce(frameRef)

  /**
   * The whole of the frame's pass across the window, so the drift is spread over
   * the longest run of scroll available rather than finishing early and sitting
   * still for the rest of the band.
   *
   * Negative to positive: the image starts a little high in its frame and ends a
   * little low, so as the page carries it UP the image translates DOWN relative
   * to it — which is what "slower than the page" looks like.
   *
   * Both hooks run whether or not `drift` is set, because hooks cannot be
   * conditional. Only the `style` is conditional, which is the cheap half.
   */
  const { scrollYProgress } = useScroll({
    target: frameRef,
    offset: ['start end', 'end start'],
  })

  const y = useTransform(scrollYProgress, [0, 1], [`${-DRIFT}%`, `${DRIFT}%`])

  return (
    <>
      <RevealFallback />

      <motion.div
        ref={frameRef}
        data-uncover=""
        className={['relative overflow-hidden', className]
          .filter(Boolean)
          .join(' ')}
        initial="hidden"
        animate={entered ? 'shown' : 'hidden'}
        variants={uncover}
      >
        <motion.div
          data-drift=""
          className={drift ? BLEED_CLASS : 'absolute inset-0'}
          style={drift ? { y } : undefined}
        >
          <motion.div
            data-settle=""
            className="h-full w-full"
            variants={settle}
          >
            <div className={hover ? HOVER_CLASS : 'h-full w-full'}>
              <Image
                src={src}
                alt={alt}
                aria-hidden={alt === '' ? 'true' : undefined}
                width={width}
                height={height}
                sizes={sizes}
                className="h-full w-full object-cover"
              />
            </div>
          </motion.div>
        </motion.div>
      </motion.div>
    </>
  )
}
