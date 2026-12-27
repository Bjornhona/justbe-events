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
 * image fills it and is then scaled about its centre, which overhangs the frame
 * by (scale - 1) / 2 at the top and the bottom, and translated DOWN by `y` — a
 * percentage of its own height, which is H.
 *
 * Motion writes `translate` before `scale`, so the translation is not itself
 * scaled, and at scroll progress p:
 *
 *   scale    1.08 + 0.07p        overhang  (0.04 + 0.035p)·H  at each end
 *   y        0.04p·H             downward
 *
 *   top edge      -(0.04 + 0.035p)·H + 0.04p·H  =  (-0.04 + 0.005p)·H   ≤ 0
 *   bottom edge    H + (0.04 + 0.035p)·H + 0.04p·H                      ≥ H
 *
 * Both hold for every p in [0, 1] — the top edge is at worst -0.035H and the
 * bottom never comes back inside the frame. That is the check to redo if either
 * number below changes: a parallax that uncovers a strip of `bg-ink-deep` at
 * the top of the hero is the usual way this effect is got wrong.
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
const ZOOM_END = 1.15

/**
 * How far the photograph lags the page over one hero's worth of scroll, as a
 * fraction of its own height. 4% against a page that has moved 100% is the
 * "slower than the page" the brief asks for, and it is the number the coverage
 * arithmetic above is balanced against — raise it without re-running that and
 * the top of the image lifts off the top of the hero.
 */
const LAG = '4%'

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
      <motion.div className="absolute inset-0" style={{ scale, y }}>
        {/* `fill` + `object-cover`, so the framing is CSS's and the hotspot's.
            `priority`: in this state the photograph is the page's LCP element
            by a wide margin. `alt=""` because the band carries nothing the type
            does not already say. */}
        <Image src={src} alt="" fill priority sizes="100vw" className="object-cover" />
      </motion.div>
    </div>
  )
}
