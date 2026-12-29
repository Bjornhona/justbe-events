'use client'

import { motion, useScroll, useTransform, type Variants } from 'motion/react'
import Image from 'next/image'
import { useRef } from 'react'

import { EASE, RevealFallback } from '@/components/Reveal'

/**
 * Client Component. The introduction's photograph: it uncovers from the bottom
 * up as it enters the screen while the image settles out of a zoom, and
 * afterwards drifts a little behind the page inside its frame.
 *
 * The second parallax on the site, after `HeroPhoto` — which is where the
 * geometry argument for this kind of thing is written out at length. This one
 * is the quiet version of it: the hero's photograph IS the hero's ground and
 * moving it moves everything, where this is one image in a column of text.
 *
 * ── THREE ELEMENTS, ONE CHANNEL EACH, AND THAT IS DELIBERATE ──────────────
 * frame (clip-path) › drift (y) › settle (scale) › the image.
 *
 * The entrance is a timed one-shot and the drift is scroll-linked, so the two
 * cannot share an element: `CursorDot` has the measurement showing what happens
 * when one transform channel arrives through `animate` and another through
 * `style` — Motion has to recover the missing start value by reading back a
 * composed matrix, and the first animation of the session comes out wrong. One
 * job per element removes the question rather than answering it.
 *
 * It also lets the variants propagate: `frame` carries the labels and `settle`
 * carries its own variants, so the uncover and the zoom are one animation with
 * one duration, started by one viewport test. `drift` sits between them with no
 * variants of its own and passes the labels down.
 *
 * ── THE GEOMETRY: WHY THE DRIFT NEVER UNCOVERS AN EDGE ────────────────────
 * The brief asks the zoom to settle at 1, which on an image exactly filling its
 * frame leaves nothing to drift INTO — any translation would show the band
 * through the gap. The hero answers the same problem by never coming below
 * `ZOOM_REST = 1.08`; here the slack is in the BOX instead, which keeps the
 * brief's figure honest: the image's natural size is a box 112% of the frame's
 * height, hung 6% above it, so "scale 1" is the whole of that box and the frame
 * still has 6% of cover at each end.
 *
 * `DRIFT` is then 4% of the box's own height, which is 4.5% of the frame's —
 * inside the 6% at both ends of the travel, with room for the rounding. The
 * zoom is about the CENTRE (no `origin-bottom` here, unlike the hero): at 1.25
 * the box overhangs 12.5% at each end, all of it inside a frame that clips, so
 * there is no edge for the origin to protect.
 *
 * ── "AFTER THAT IT DRIFTS" ────────────────────────────────────────────────
 * The drift is continuous rather than gated to start when the entrance ends,
 * and the brief is satisfied without a gate because of WHERE the entrance
 * happens: the frame is a tenth of a viewport inside the bottom edge when it
 * fires, so the scroll progress is barely off zero and the drift is at the
 * start of its range, which is where it would have been parked anyway. Gating
 * it would mean jumping from a held 0 to wherever the progress had reached by
 * the time the gate opened, which is the one thing that WOULD be visible.
 *
 * ── REDUCED MOTION AND NO JAVASCRIPT ──────────────────────────────────────
 * Three moving parts, three attributes, all of them listed in the reduced-motion
 * block in `globals.css` and in `RevealFallback`'s <noscript>:
 *
 *   data-uncover   the clip, which needs `clip-path: none` — a property neither
 *                  of those lists had to reset before this component existed
 *   data-drift     the parallax, `transform: none`
 *   data-settle    the zoom, `transform: none`
 *
 * This is the case those lists exist for. Motion server-renders the `hidden`
 * variant inline, so with scripting off the markup says `clip-path: inset(100%
 * 0% 0% 0%)` and the photograph is a blank space — not dimmed, GONE. Both
 * resets are load-bearing, and the <noscript> one is the only thing standing
 * between a visitor with no JavaScript and an empty column.
 */

/** The brief's figure, shared by the uncover and the zoom: they are one move. */
const ENTRANCE_DURATION = 1.2

/** Where the image settles from. Also the brief's. */
const ZOOM_FROM = 1.25

/**
 * The box, and the travel inside it, as percentages. See the geometry note:
 * `BLEED` is of the FRAME's height and `DRIFT` is of the BOX's own, because
 * that is the box a percentage `y` resolves against.
 */
const BLEED_CLASS = 'absolute inset-x-0 -top-[6%] h-[112%]'
const DRIFT = 4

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

export default function AboutPhoto({
  src,
  width,
  height,
  sizes,
}: {
  src: string
  width: number
  height: number
  sizes: string
}) {
  const frameRef = useRef<HTMLDivElement>(null)

  /**
   * The whole of the frame's pass across the window, so the drift is spread over
   * the longest run of scroll available rather than finishing early and sitting
   * still for the rest of the band.
   *
   * Negative to positive: the image starts a little high in its frame and ends a
   * little low, so as the page carries it UP the image translates DOWN relative
   * to it — which is what "slower than the page" looks like.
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
        className="relative aspect-[4/5] w-full overflow-hidden"
        initial="hidden"
        whileInView="shown"
        viewport={{ once: true, margin: '-10% 0px' }}
        variants={uncover}
      >
        <motion.div
          data-drift=""
          className={BLEED_CLASS}
          style={{ y }}
        >
          <motion.div
            data-settle=""
            className="h-full w-full"
            variants={settle}
          >
            <Image
              src={src}
              // Decorative. The introduction beside it is the content, and a
              // description here would be a second telling of it — so the image
              // is taken out of the accessibility tree entirely rather than
              // announced as an unlabelled graphic.
              alt=""
              aria-hidden="true"
              width={width}
              height={height}
              sizes={sizes}
              className="h-full w-full object-cover"
            />
          </motion.div>
        </motion.div>
      </motion.div>
    </>
  )
}
