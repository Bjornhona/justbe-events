'use client'

import { motion, useSpring } from 'motion/react'
import { useEffect, useState } from 'react'

/**
 * The hero's full stop, let off the leash: one teal dot that trails the pointer
 * across the whole page. The brand element the page already has, doing more
 * work — not a second effect competing with it. The hero's own static dot is
 * untouched and stays exactly where it is (see `sections/HeroText.tsx`).
 *
 * Mounted once, in `[locale]/layout.tsx`, for the reason `SmoothScroll` is
 * mounted there and not in `app/layout.tsx`: that layout is also above
 * `/studio`, and Sanity Studio is somebody else's application. A trailing dot
 * over a content editor is noise.
 *
 * ── IT IS ALONGSIDE THE NATIVE CURSOR, NOT INSTEAD OF IT ───────────────────
 * No `cursor: none` anywhere. The OS cursor is the thing that reports what is
 * clickable, where the hit point is, and when the page is busy, and a 12px
 * circle lagging 80ms behind can do none of that. Hiding the real one is what
 * turns a flourish into a usability bug — the visitor loses the hotspot and the
 * I-beam over text. This sits behind the pointer and says nothing it is not
 * entitled to say.
 *
 * ── THE COLOUR IS FIXED, NOT BLENDED ──────────────────────────────────────
 * `bg-jb-500` and no `mix-blend-mode`. jb-500 is the one step `.dark` leaves
 * alone — it is the brand value rather than a role, so it is the same teal in
 * both themes and reads against both grounds (see the ramp notes in
 * `globals.css`). A blend mode would make the dot's colour a function of
 * whatever it happens to be over, and this page is half photographs: over the
 * hero video it would be a different colour every frame, and over a dark
 * photograph on the dark theme it would vanish. A dot that disappears
 * unpredictably is worse than no dot.
 *
 * ── WHAT IS DELIBERATELY NOT HERE ─────────────────────────────────────────
 * No ring, no label, no inversion over media, and no scale on scroll. One
 * element, two states.
 */

/**
 * Diameter in px, and the single source of the geometry: `left`/`top` take
 * minus half of it so the box's centre lands on the pointer and `scale` grows
 * about that centre. Written in JS rather than as a `size-3` class precisely
 * so the offset cannot drift out of step with the size.
 */
const SIZE = 12

/** 2.5× over anything interactive. */
const ACTIVE_SCALE = 2.5

/**
 * CRITICALLY DAMPED, AND THE NUMBERS ARE THE SPEC RATHER THAN A FEEL.
 *
 * A spring following a moving target settles at a constant lag of
 * `damping / stiffness` seconds, and it overshoots unless
 * `damping >= 2 * sqrt(stiffness * mass)`. Wanting an 80ms trail AND no
 * overshoot pins both numbers: critical damping is 2*sqrt(600) = 48.99, so 50
 * is a hair over, and 50/600 = 83ms of lag.
 *
 * So the two acceptance criteria are not in tension here, they are the same
 * equation read twice. Raising `stiffness` alone shortens the trail and keeps
 * it clean; lowering `damping` alone lengthens the trail and buys a wobble.
 * Move them together or the dot starts orbiting the pointer.
 *
 * Both configs were run through Motion's own `spring` generator rather than
 * trusted to the algebra: a 0→100 step peaks at exactly 100.000 — zero
 * overshoot, not merely a small one — and reports `done` at 400ms. The 400ms
 * is how long a STOPPED pointer takes to be caught to the last sub-pixel, not
 * the trail; while the pointer is moving the gap is the 83ms above.
 *
 * ── THE SPRING'S 83ms IS NOT THE WHOLE TRAIL ──────────────────────────────
 * Measured in a real browser, per animation frame, during a 360px/s sweep: the
 * dot runs 39px behind, which is 107ms — not 83ms. The missing ~24ms is the
 * rest of the pipeline the algebra does not model (pointer event → listener →
 * motion value → Motion's frame loop → style write → compositor), about a
 * frame and a half.
 *
 * It is recorded because it is the number that would otherwise be re-derived
 * wrongly: anyone retuning this from `damping / stiffness` alone will land
 * consistently ~25ms slower than they intended. The same sweep confirmed zero
 * frames where the dot passed the pointer, zero direction reversals while
 * settling, and a final resting gap of 0.000px.
 */
const FOLLOW = { stiffness: 600, damping: 50, mass: 1 }

/**
 * The grow. Also critically damped (2*sqrt(500) = 44.72, so 45 clears it) and
 * measured the same way: no overshoot, `done` at 420ms, with most of the
 * visible travel inside the first third of that.
 */
const GROW = { stiffness: 500, damping: 45, mass: 1 }

export default function CursorDot() {
  // Both gates, as one fact. False on the server and on the first client
  // render, which is what keeps hydration quiet: there is no markup to
  // disagree about, because there is no markup.
  const [enabled, setEnabled] = useState(false)

  // The pointer has moved at least once, so the dot has somewhere to be.
  const [placed, setPlaced] = useState(false)

  /**
   * ALL THREE TRANSFORM CHANNELS ARE SPRINGS IN `style`, AND THAT IS A FIX.
   *
   * The grow was first written as `animate={{ scale: active ? 2.5 : 1 }}` with
   * `active` in React state, which measured wrong in the browser: the state was
   * always correct, but the FIRST hover of the session rendered at scale 1 and
   * only the second onwards animated. The cause is the split — `x` and `y`
   * arrive as motion values in `style` and are known to Motion from the first
   * frame, while `scale` existed only in `animate`, so for its first animation
   * Motion had to recover a starting value by reading back a composed
   * `transform` matrix that already held the translation. Declaring all three
   * the same way removes the question.
   *
   * It is also simply less machinery. `scale` is set straight from the pointer
   * event below, so hovering a link now causes NO React render at all — the
   * only state left in this component is the two gates, which change a couple
   * of times a session rather than a couple of times a second.
   */
  const x = useSpring(0, FOLLOW)
  const y = useSpring(0, FOLLOW)
  const scale = useSpring(1, GROW)

  /**
   * ── NOT RENDERED, RATHER THAN RENDERED STILL ──────────────────────────────
   * Reduce Motion gets no dot at all. A trailing dot with the trail removed is
   * a dot sitting exactly under the cursor, which is a second cursor — the
   * effect is the lag, so a version without the lag is not a gentler version
   * of it.
   *
   * `(hover: none)` is the other half, and it is the same argument about a
   * different input. A touch screen has no pointer between taps: the dot would
   * sit wherever the last tap landed, a teal full stop abandoned mid-page, and
   * it would jump rather than trail because there is nothing continuous to
   * follow.
   *
   * ── matchMedia AND NOT `useReducedMotion()` ───────────────────────────────
   * Two reasons, and the first is the one that decides it: there is no hook for
   * `(hover: none)`, so a listener is needed here regardless and a second
   * mechanism beside it would just be a second thing to keep in step.
   *
   * The second is that `useReducedMotion` reads the preference once with no
   * subscription — fine for `Reveal`, where a CSS rule in `globals.css` covers
   * the gap, but this component has no CSS fallback to lean on because the
   * fallback IS not existing. `SmoothScroll` subscribes for exactly the same
   * reason. So: flip the OS setting with the tab open and the dot leaves;
   * plug a mouse into a tablet and it arrives.
   */
  useEffect(() => {
    const hover = window.matchMedia('(hover: hover)')
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')

    const sync = () => setEnabled(hover.matches && !reduce.matches)

    sync()
    hover.addEventListener('change', sync)
    reduce.addEventListener('change', sync)

    return () => {
      hover.removeEventListener('change', sync)
      reduce.removeEventListener('change', sync)
    }
  }, [])

  useEffect(() => {
    if (!enabled) return

    /**
     * THE FIRST MOVE PLACES THE DOT; EVERY ONE AFTER IT IS FOLLOWED.
     *
     * `jump` sets the spring without animating. Without it the springs would
     * start at 0,0 and the first movement of the session would fly the dot in
     * diagonally from the top-left corner of the viewport — a one-off
     * animation that has nothing to do with the pointer and reads as a bug.
     * It is also why nothing renders until `placed`: a dot parked at 0,0
     * waiting for a mouse that has not moved yet is a stray mark in the corner
     * of the page.
     */
    const onMove = (event: PointerEvent) => {
      if (placed) {
        x.set(event.clientX)
        y.set(event.clientY)
      } else {
        x.jump(event.clientX)
        y.jump(event.clientY)
        setPlaced(true)
      }
    }

    /**
     * `pointerover` AND NOT A CHECK INSIDE `onMove`.
     *
     * `closest()` walks the ancestor chain, and `pointermove` fires at the
     * pointer's own rate — up to 1000Hz on a high-polling mouse, and more than
     * once per frame on any trackpad. `pointerover` fires only when the pointer
     * enters a DIFFERENT element, which is precisely when the answer can
     * change, so the walk happens a handful of times per second instead of a
     * thousand.
     *
     * It covers leaving as well as entering, which is easy to doubt: moving off
     * a link onto the paper is entering the paper, so `pointerover` fires there
     * and the check comes back false. No `pointerout` handler needed.
     *
     * The one gap is an active element being REMOVED from under a stationary
     * pointer — closing the mobile overlay by keyboard, say — where the dot
     * stays large until the pointer next moves. Accepted: the overlay is below
     * `lg` and the gate closes on the next pixel of movement.
     */
    const onOver = (event: PointerEvent) => {
      const node = event.target
      const over = node instanceof Element && node.closest('[data-cursor]') !== null
      scale.set(over ? ACTIVE_SCALE : 1)
    }

    // Passive: neither handler calls `preventDefault`, and saying so keeps
    // `pointermove` off the blocking path during a scroll.
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerover', onOver, { passive: true })

    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerover', onOver)
    }
    // `placed` is in here, so this re-subscribes exactly once in a session —
    // the swap is synchronous and no event can fall between the two listeners.
    // The alternative is a ref shadowing the state, which is two sources of
    // truth for one fact and a worse trade than one listener swap.
  }, [enabled, placed, x, y, scale])

  if (!enabled || !placed) return null

  return (
    <motion.div
      // Decorative in the strictest sense: it reports nothing that is not
      // already reported by the element underneath it.
      aria-hidden="true"
      // A handle for finding the dot from outside. Note it does NOT match the
      // `[data-cursor]` selector above — an attribute selector matches the
      // whole name, so `data-cursor-dot` is a different attribute and the dot
      // cannot mark itself as something to grow over.
      data-cursor-dot=""
      /**
       * `pointer-events-none` is the whole of "never blocks a click". It also
       * keeps the dot out of `onOver`'s own reckoning — `event.target` can
       * never be this element, so it cannot see itself and latch open.
       *
       * `fixed` is why there is no scrollbar and no layout shift at any width:
       * a fixed element is out of flow, so it reserves nothing, and it is
       * excluded from the viewport's scrollable overflow region, so a dot
       * tracking the pointer to the far right edge cannot widen the document.
       *
       * `z-100` clears the mobile overlay's `z-50`, which is the highest thing
       * on the site. The dot is above everything by definition — it is the
       * pointer, and the pointer is never behind the page.
       */
      className="bg-jb-500 pointer-events-none fixed z-100 rounded-full"
      // Motion composes the three into one `transform` with the scale
      // innermost, so the dot grows about its own centre — which `left`/`top`
      // have already put on the pointer.
      style={{
        x,
        y,
        scale,
        width: SIZE,
        height: SIZE,
        left: -SIZE / 2,
        top: -SIZE / 2,
      }}
    />
  )
}
