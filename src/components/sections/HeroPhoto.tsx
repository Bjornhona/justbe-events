'use client'

import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react'
import Image from 'next/image'
import { useRef } from 'react'

/**
 * The hero's full-bleed photograph, in the `overlay` state — the image only.
 * The three scrim layers stay in `Hero`, where their stops are argued for and
 * where the layer order is decided.
 *
 * It is a Client Component for one reason: the photograph is scroll-linked. It
 * zooms slowly as the hero leaves and lags behind the page while it goes, which
 * is the second scroll-linked effect on the site and the first parallax — see
 * the note in `Reveal`, which used to say there was none, and
 * `sections/ProcessThread`, which used to be the only exception.
 *
 * ── ONLY THIS STATE ───────────────────────────────────────────────────────
 * `bands` has a photograph too, and it does not get this. The two are not the
 * same object: in `bands` the media is a SIBLING of the type with its own 70svh
 * band and nothing over it, and a band that drifts while the paper below it
 * does not reads as a seam between the two rather than as depth. `overlay` is
 * the one state where the photograph is the hero's ground, the type sits on it,
 * and moving it moves everything at once. See `Hero` for why those two states
 * are built the opposite way round.
 *
 * ── THE GEOMETRY, AND WHY IT NEVER UNCOVERS A CORNER ──────────────────────
 * The frame is `absolute inset-0`, so its box is the section's: height H. The
 * travel is now 22% of that and the zoom ends at 1.22 — five and a half times
 * the lag the first pass had — and at those numbers WHERE THE SCALE IS ANCHORED
 * stops being a detail and becomes the whole thing that makes it legal.
 *
 * Scaled about its CENTRE, the layer overhangs by (s - 1)/2 at each end, so a
 * downward travel of d needs s ≥ 1 + 2d to keep the top covered: 22% of travel
 * would need a 1.44 zoom, and 1.22 would uncover 11% of the hero's height. The
 * brief asks for both 22% and 1.22, and those two numbers are only consistent
 * with each other about the BOTTOM edge, where the whole of (s - 1) is spent
 * overhanging upward — exactly the direction the travel is uncovering. Hence
 * `origin-bottom`.
 *
 * With the origin at O = (cx, H) and Motion writing `translate` before `scale`,
 * a point p maps to O + S·(p - O) + (0, d), so at scroll progress p:
 *
 *   scale  s = 1.08 + 0.14p        d = 0.22p·H  downward
 *
 *   top edge      H(1 - s) + d  =  (0.08p - 0.08)·H   ≤ 0   for p ≤ 1
 *   bottom edge   H + d         =  (1 + 0.22p)·H      ≥ H
 *
 * Both hold across [0, 1], and both are EQUALITIES at an end of the range: the
 * bottom edge is exactly flush at rest and the top edge exactly flush when the
 * hero has gone. Flush is covered, but it is covered by zero pixels, and a
 * fractional viewport height or a rounded layout is all it would take to open a
 * hairline of `bg-hero-scrim` along one edge. So the layer is given a 1px bleed at
 * the top and the bottom (`-inset-y-px`, clipped away by the frame's own
 * `overflow-hidden`), which turns both equalities into a 1px margin — see
 * BLEED. That is the check to redo if either number changes: a parallax that
 * uncovers a strip at the edge of the hero is the usual way this is got wrong.
 *
 * `overflow-hidden` on the frame rather than relying on the section's: the
 * clipping belongs to the thing being scaled, so this component is correct
 * wherever it is put.
 *
 * ── WHY THE REF IS NOT ON THE MOVING ELEMENT ──────────────────────────────
 * `useScroll` measures its target with `getBoundingClientRect`, which reports
 * the TRANSFORMED box. Put the ref on the element Motion is scaling and the
 * measurement feeds back into the thing it is measuring. So the frame is static
 * and only the layer inside it moves.
 *
 * ── REDUCED MOTION ────────────────────────────────────────────────────────
 * The photograph sits at its resting 1.08 and never moves — "everything is in
 * its final place" in the sense that matters here, since 1.08 IS the place it
 * starts in and the only alternative is to re-crop the image for one visitor.
 * The origin does move that crop, for everyone and not only for this visitor:
 * scaled about its centre the layer gave up 4% at each end, and scaled about
 * its bottom it gives up 8% at the top and nothing at the foot. The same amount
 * of photograph, framed 4% lower down it. `object-cover` and the hotspot still
 * decide what that window lands on.
 *
 * Note HOW it is switched off: by collapsing the output range, not by rendering
 * different markup. `useReducedMotion()` returns null on the server and a real
 * answer on the client's first render, so a branch that changes the element or
 * its style attribute is a hydration mismatch — the trap documented at length
 * in `HeroText` and `HeroMedia`. Both branches render `scale(1.08)` and
 * `translateY(0%)` at rest, so server and client agree byte for byte.
 */

/** The crop at rest. The scroll takes it to `ZOOM_END`. */
const ZOOM_REST = 1.08
const ZOOM_END = 1.22

/**
 * How far the photograph lags the page over one hero's worth of scroll, as a
 * fraction of its own height. 22% against a page that has moved 100% is the
 * "slower than the page" the brief asks for — the image rises at 78% of the
 * page's rate — and it is the number the coverage arithmetic above is balanced
 * against. It is tied to `ZOOM_END` by one equation, `LAG ≤ ZOOM_END - 1`, so
 * neither moves without the other.
 */
const LAG = '22%'

/**
 * The hairline guard. The coverage arithmetic above is exact rather than
 * generous — flush at the bottom at rest, flush at the top once the hero has
 * gone — so the layer is grown 1px past the frame at each end and the frame
 * clips it back. Pixels, not a percentage: what it is insuring against is
 * rounding, which does not scale with the viewport.
 */
const BLEED = 'absolute inset-x-0 -inset-y-px'

export default function HeroPhoto({ src }: { src: string }) {
  const shouldReduceMotion = useReducedMotion() ?? false
  const frameRef = useRef<HTMLDivElement>(null)

  // 0 with the hero at rest — it starts at the top of the document, so its top
  // edge is already at the viewport's — and 1 when the whole section has gone
  // past. `useTransform` clamps, so a rubber-band overscroll above zero cannot
  // push the scale back under 1.08 and uncover an edge.
  const { scrollYProgress } = useScroll({
    target: frameRef,
    offset: ['start start', 'end start'],
  })

  const scale = useTransform(
    scrollYProgress,
    [0, 1],
    shouldReduceMotion ? [ZOOM_REST, ZOOM_REST] : [ZOOM_REST, ZOOM_END],
  )
  const y = useTransform(
    scrollYProgress,
    [0, 1],
    shouldReduceMotion ? ['0%', '0%'] : ['0%', LAG],
  )

  return (
    <div
      ref={frameRef}
      className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
    >
      <motion.div className={`${BLEED} origin-bottom`} style={{ scale, y }}>
        {/* `fill` + `object-cover`, so the framing is CSS's and the hotspot's.
            `priority`: in this state the photograph is the page's LCP element
            by a wide margin. `alt=""` because the band carries nothing the type
            does not already say. */}
        <Image src={src} alt="" fill priority sizes="100vw" className="object-cover" />
      </motion.div>
    </div>
  )
}
