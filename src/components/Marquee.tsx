'use client'

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react'

/**
 * Client Component. One sequence of content, repeated and moved right to left
 * for as long as it is on screen. The project's only continuous animation —
 * everything else either arrives once (`Reveal`) or follows the scroll.
 *
 * It is content-agnostic on purpose: it knows how to tile and move a strip, and
 * nothing about type, colour or what a phrase is. `sections/MovingBand.tsx` is
 * the one caller and owns all of that, which is also what keeps the star, the
 * accent grammar and the Sanity read on the server's side of the boundary.
 *
 * ── THE PERIOD IS MEASURED, NOT DECLARED ──────────────────────────────────
 * The speed is a constant in pixels per second, so the DURATION is a function
 * of how wide one repeat of the content happens to be — which depends on the
 * text, the viewport, and whether the display font has loaded yet. None of
 * those is knowable from CSS, so the loop is measured in the browser and handed
 * to CSS as two custom properties.
 *
 * What is measured is the distance between the LEFT EDGES of two consecutive
 * copies, not the width of one of them. Those are the same number only if there
 * is no space between copies, and this component deliberately makes no
 * promises about that: the caller puts the spacing inside its own sequence (the
 * band's star carries symmetric margins), but a caller that used a flex `gap`
 * instead would break a width-based loop with a visible jump at the seam, and
 * the fault would be a long way from the cause. `offsetLeft` difference is the
 * period whatever the spacing is made of.
 *
 * ── HOW MANY COPIES ───────────────────────────────────────────────────────
 * Enough to cover the viewport plus the one period the strip travels before it
 * is reset, which is `ceil(width / period) + 1` — and never fewer than two,
 * because the measurement needs a second copy to measure against. Two is also
 * what the server renders, so the markup is complete and static before any of
 * this runs.
 *
 * ── RESIZEOBSERVER ON THE RAIL, NOT ON A COPY ─────────────────────────────
 * Both observed boxes are ones that outlive a re-render: the viewport, which
 * changes with the window, and the rail, whose width changes BOTH when the font
 * swaps in (every copy gets wider) and when the copy count changes. Observing
 * the first copy instead would mean re-subscribing every time the count moved,
 * and holding a reference to an element React is free to replace.
 *
 * It settles in two passes rather than looping: the period does not depend on
 * the copy count, so the second measurement writes the same two values back and
 * React bails out of the render.
 *
 * ── IT PAUSES OFF SCREEN, AND THAT IS THE ONLY PAUSE ──────────────────────
 * The component's one piece of state, published as `data-paused` because an
 * IntersectionObserver is the only thing that can answer the question. What the
 * attribute means — `animation-play-state`, so the strip stops where it is
 * rather than resetting — is a rule in `globals.css`, which also records why
 * there is no pause on hover.
 *
 * ── REDUCED MOTION ────────────────────────────────────────────────────────
 * `motion-safe:` on the animation utility, so the strip simply never animates
 * and stands still at its starting position — the first phrase reading from the
 * left edge. Unlike a reveal there is no "final place" to put it in: a loop's
 * end state is its start state. The media query is evaluated by CSS rather than
 * by `useReducedMotion()`, so flipping the OS setting with the tab open takes
 * effect, and `globals.css` switches `.animate-marquee` off a second time in its
 * reduced-motion block for the same reason it does `.animate-sweep` — a named
 * animation that can be written somewhere that forgets the variant.
 *
 * WITH NO JAVASCRIPT the strip lands on exactly that state, by construction and
 * not by a fallback: nothing measures, so the animation utility is never
 * applied, and both custom properties keep the `0px` / `0s` defaults the
 * keyframes declare. The content is server-rendered and visible either way.
 */

/** Pixels per second. The brief's figure; see `MovingBand`. */
const SPEED = 60

/** Two is the floor: the second copy is what the period is measured against. */
const MIN_COPIES = 2

export default function Marquee({
  children,
  speed = SPEED,
  className,
}: {
  /** One repeat of the strip. Rendered `copies` times, side by side. */
  children: ReactNode
  /** Pixels per second, left. */
  speed?: number
  /** Type and colour for the strip — the caller's business, not this file's. */
  className?: string
}) {
  const viewportRef = useRef<HTMLDivElement>(null)
  const railRef = useRef<HTMLDivElement>(null)

  // 0 until measured, which is also "do not animate yet".
  const [period, setPeriod] = useState(0)
  const [copies, setCopies] = useState(MIN_COPIES)

  // Starts paused: a band below the fold should not be animating before the
  // observer has had a chance to say so. Same value on the server and on the
  // first client render, so there is nothing to hydrate around.
  const [offScreen, setOffScreen] = useState(true)

  useEffect(() => {
    const viewport = viewportRef.current
    const rail = railRef.current
    if (!viewport || !rail) return

    const measure = () => {
      const [first, second] = rail.children
      if (!(first instanceof HTMLElement) || !(second instanceof HTMLElement)) {
        return
      }

      // Layout, not geometry: `offsetLeft` ignores the transform the animation
      // is writing, so this reads the same mid-flight as it does at rest.
      const step = second.offsetLeft - first.offsetLeft
      if (step <= 0) return

      setPeriod(step)
      setCopies(Math.max(MIN_COPIES, Math.ceil(viewport.clientWidth / step) + 1))
    }

    measure()

    const observer = new ResizeObserver(measure)
    observer.observe(viewport)
    observer.observe(rail)

    return () => observer.disconnect()
  }, [children])

  useEffect(() => {
    const viewport = viewportRef.current
    if (!viewport) return

    const observer = new IntersectionObserver(([entry]) =>
      setOffScreen(!entry.isIntersecting),
    )
    observer.observe(viewport)

    return () => observer.disconnect()
  }, [])

  return (
    // `aria-hidden` covers the whole strip, stars included. The caller renders
    // the same words once, as a paragraph, where a screen reader can read them
    // in one pass instead of however many copies happen to be on screen.
    //
    // `h-full` with `items-center` is what centres the line in the band: the
    // caller owns the height, and without it this box would shrink-wrap the
    // rail and sit at the top of the section. `overflow-hidden` is what makes
    // the strip a strip; it also means the rail cannot widen the document
    // however many copies it holds, so there is no horizontal scrollbar at any
    // width.
    //
    // `data-marquee` is a handle for finding the band from outside — nothing
    // selects on it today. Note that it does NOT match `[data-marquee-track]`:
    // an attribute selector matches the whole name, so the pause rule cannot
    // reach this element.
    <div
      ref={viewportRef}
      aria-hidden="true"
      data-marquee=""
      className={['flex h-full items-center overflow-hidden', className]
        .filter(Boolean)
        .join(' ')}
    >
      <div
        ref={railRef}
        data-marquee-track=""
        data-paused={offScreen ? '' : undefined}
        className={[
          'flex w-max shrink-0 whitespace-nowrap',
          period > 0 && 'motion-safe:animate-marquee',
        ]
          .filter(Boolean)
          .join(' ')}
        style={
          {
            '--marquee-distance': `${period}px`,
            '--marquee-duration': `${period / speed}s`,
          } as CSSProperties
        }
      >
        {Array.from({ length: copies }, (_, index) => (
          // A copy is a box of its own rather than the children spilled
          // straight into the rail, because the period is the distance between
          // two copies — which needs two boxes to be the distance between.
          <div key={index} className="flex shrink-0 items-center">
            {children}
          </div>
        ))}
      </div>
    </div>
  )
}
