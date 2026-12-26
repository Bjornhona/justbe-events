'use client'

import { motion, useMotionValue, useSpring, useTransform } from 'motion/react'
import { useEffect, useRef, useState } from 'react'

/**
 * The hero's full stop, let off the leash: one teal dot that trails the pointer
 * across the whole page, and opens into a ring over anything pressable. The
 * brand element the page already has, doing more work — not a second effect
 * competing with it. The hero's own static dot is untouched and stays exactly
 * where it is (see `sections/HeroText.tsx`).
 *
 * Mounted once, in `[locale]/layout.tsx`, for the reason `SmoothScroll` is
 * mounted there and not in `app/layout.tsx`: that layout is also above
 * `/studio`, and Sanity Studio is somebody else's application. A trailing dot
 * over a content editor is noise.
 *
 * ── A RING, NOT A BIGGER DOT, AND THAT IS THE WHOLE POINT ──────────────────
 * This started as a solid dot that grew to 2.5× over a link, which covered the
 * words it was advertising: the visitor aimed at a label and the thing that was
 * supposed to confirm the target hid it. So the filled dot shrinks away to
 * nothing and an OPEN ring opens in its place, 44px across with a 1.5px line
 * and no fill. The confirmation now surrounds the target instead of sitting on
 * top of it, and 44px is not an arbitrary diameter — it is the pointer-target
 * floor the rest of the site builds to (`min-h-11` on the hero CTA), so the
 * ring draws the hit area rather than merely decorating its centre.
 *
 * ── IT IS ALONGSIDE THE NATIVE CURSOR, NOT INSTEAD OF IT ───────────────────
 * No `cursor: none` anywhere. The OS cursor is the thing that reports what is
 * clickable, where the hit point is, and when the page is busy, and a 12px
 * circle lagging ~107ms behind can do none of that. Hiding the real one is what
 * turns a flourish into a usability bug — the visitor loses the hotspot and the
 * I-beam over text. This sits behind the pointer and says nothing it is not
 * entitled to say.
 *
 * ── THE COLOUR IS FIXED, NOT BLENDED ──────────────────────────────────────
 * `jb-500` and no `mix-blend-mode`. jb-500 is the one step `.dark` leaves
 * alone — it is the brand value rather than a role, so it is the same teal in
 * both themes and reads against both grounds (see the ramp notes in
 * `globals.css`). A blend mode would make the ring's colour a function of
 * whatever it happens to be over, and this page is half photographs: over the
 * hero video it would be a different colour every frame, and over a dark
 * photograph on the dark theme it would vanish. A ring that disappears
 * unpredictably is worse than no ring.
 *
 * The one exception is the case a fixed colour cannot survive: a button that is
 * ITSELF filled with the brand teal, where a teal ring is invisible. Those are
 * tagged `data-cursor="brand"` and the ring switches to `--color-on-brand` —
 * the same near-black the label on those buttons already uses, so the ring
 * belongs to the button rather than fighting it. See `TONE` below.
 *
 * ── WHAT IS DELIBERATELY NOT HERE ─────────────────────────────────────────
 * No label, no inversion over media, and no scale on scroll.
 */

/** The resting dot. 12px, the same circle the headline ends on. */
const DOT = 12

/**
 * The ring, as OUTER DIAMETERS IN PIXELS rather than scale factors — because
 * this layer animates its box and never its transform. See the note on the ring
 * element below for why.
 *
 * Closed is exactly `DOT`, not zero, which is what makes it "close back into the
 * dot" rather than evaporate: the two layers cross over at the same diameter, so
 * the handover has no seam. Pressed is a ~12% tightening — enough to read as a
 * response, not as a jump.
 *
 * These are true outer diameters: the line is an INSET shadow, so it is drawn
 * inside the box rather than added to it.
 */
const RING_OPEN = 44
const RING_CLOSED = DOT
const RING_PRESSED = 39

/**
 * The line, AS AN INSET BOX-SHADOW AND NOT A BORDER — which is not a style
 * preference, it is the only one of the three that can draw 1.5px.
 *
 * Measured in Chrome at a 4× device pixel ratio, three 44px circles side by
 * side on a white ground, each asked for a 1.5px line:
 *
 *   border: 1.5px solid          → 1.00px rendered (computed style says "1px")
 *   outline: 1.5px solid         → 1.00px rendered
 *   box-shadow: inset 0 0 0 1.5px → 1.50px rendered ✓
 *
 * Chrome floors border and outline widths to whole CSS pixels; the half pixel
 * is silently thrown away, and `getComputedStyle` admits it by reporting back
 * `1px`. The inset shadow is rasterised with antialiasing and keeps the 0.5.
 * So if this is ever "tidied up" into a `border` the line quietly gets a third
 * thinner. A 2px border is the honest alternative, not a 1.5px one.
 */
const LINE = 1.5
const line = (color: string) => `inset 0 0 0 ${LINE}px ${color}`

/**
 * The two ring colours. Plain CSS variables rather than Tailwind classes
 * because this is set from an event handler onto a motion value, not from
 * markup — see `ink` below.
 */
const TONE = {
  brand: 'var(--color-jb-500)',
  /** On a button already filled with jb-500/jb-700, where teal on teal is nothing. */
  onBrand: 'var(--color-on-brand)',
} as const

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
 * overshoot, not merely a small one — and reports `done` at 400ms.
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
 * The open/close, also critically damped (2*sqrt(500) = 44.72, so 45 clears it)
 * and measured the same way: no overshoot, `done` at 420ms, with most of the
 * visible travel inside the first third of that.
 */
const GROW = { stiffness: 500, damping: 45, mass: 1 }

/**
 * What the pointer is over, as the dot cares about it. Read from the VALUE of
 * `data-cursor` rather than from the tag, so every one of these is a decision
 * somebody made in the markup and not a side effect of which element a section
 * happens to use.
 *
 *   (absent)  idle   — the resting dot
 *   ""        ring   — pressable: links, buttons, the switches
 *   "brand"   ring in `--color-on-brand` — pressable AND filled with brand teal
 *   "text"    hidden — a text field, where both layers get out of the way
 */
type Tone = 'idle' | 'ring' | 'brand' | 'hidden'

function toneOf(node: EventTarget | null): Tone {
  if (!(node instanceof Element)) return 'idle'

  const el = node.closest('[data-cursor]')
  if (!el) return 'idle'

  switch (el.getAttribute('data-cursor')) {
    case 'text':
      return 'hidden'
    case 'brand':
      return 'brand'
    default:
      return 'ring'
  }
}

export default function CursorDot() {
  // Both gates, as one fact. False on the server and on the first client
  // render, which is what keeps hydration quiet: there is no markup to
  // disagree about, because there is no markup.
  const [enabled, setEnabled] = useState(false)

  // The pointer has moved at least once, so the dot has somewhere to be.
  const [placed, setPlaced] = useState(false)

  /**
   * EVERY ANIMATED CHANNEL IS A SPRING IN `style`, AND THAT IS A FIX.
   *
   * The hover state was first written as `animate={{ scale: active ? … : 1 }}`
   * with `active` in React state, which measured wrong in the browser: the
   * state was always correct, but the FIRST hover of the session rendered
   * unscaled and only the second onwards animated. The cause is the split — `x`
   * and `y` arrive as motion values in `style` and are known to Motion from the
   * first frame, while `scale` existed only in `animate`, so for its first
   * animation Motion had to recover a starting value by reading back a composed
   * `transform` matrix that already held the translation. Declaring everything
   * the same way removes the question.
   *
   * It is also simply less machinery. These are all set straight from pointer
   * events below, so hovering a link causes NO React render at all — the only
   * state left in this component is the two gates, which change a couple of
   * times a session rather than a couple of times a second.
   */
  const x = useSpring(0, FOLLOW)
  const y = useSpring(0, FOLLOW)
  const dotScale = useSpring(1, GROW)
  const ringSize = useSpring(RING_CLOSED, GROW)
  const ringOpacity = useSpring(0, GROW)

  /**
   * The ring's colour.
   *
   * A plain motion value, NOT a spring: teal and near-black are not two points
   * on a line anybody wants to travel along, and interpolating them would drag
   * a muddy green through the middle. It snaps — and it snaps at the moment the
   * ring is still closed, so the change is not visible as a change.
   *
   * It holds a `var(--color-…)` string rather than a literal, so the ring reads
   * the same token the rest of the page does and cannot drift from it. `shadow`
   * wraps it into the inset shadow that actually draws the line, which keeps
   * `TONE` readable as two colours rather than two shadow strings.
   */
  const ink = useMotionValue<string>(TONE.brand)
  const shadow = useTransform(ink, line)

  /**
   * Refs rather than state, because these two are READ by the handlers rather
   * than rendered: a press has to combine with whatever the pointer is over
   * (press tightens the ring, and only when there IS a ring), so each handler
   * needs the other's current answer. State would re-render for nothing and, if
   * anything, go stale inside a listener that is subscribed once.
   */
  const toneRef = useRef<Tone>('idle')
  const pressedRef = useRef(false)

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
     * The one place the two layers are resolved, so the dot and the ring can
     * never disagree about which of them is showing. Called by every handler
     * rather than each one setting what it happens to know about.
     */
    const apply = () => {
      const tone = toneRef.current

      // A text field hides BOTH layers. The native I-beam is the only cursor
      // that belongs over an input — it shows the caret position, which is the
      // whole job — and a 44px ring around it would sit on the words being
      // typed. The dot is no better: it trails into the text it is covering.
      if (tone === 'hidden') {
        dotScale.set(0)
        ringSize.set(RING_CLOSED)
        ringOpacity.set(0)
        return
      }

      if (tone === 'idle') {
        dotScale.set(1)
        ringSize.set(RING_CLOSED)
        ringOpacity.set(0)
        return
      }

      // Pressable: the dot shrinks away and the ring opens in its place.
      ink.set(tone === 'brand' ? TONE.onBrand : TONE.brand)
      dotScale.set(0)
      ringSize.set(pressedRef.current ? RING_PRESSED : RING_OPEN)
      ringOpacity.set(1)
    }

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
     * and the tone comes back `idle`. No `pointerout` handler needed.
     *
     * The one gap is an active element being REMOVED from under a stationary
     * pointer — closing the mobile overlay by keyboard, say — where the ring
     * stays open until the pointer next moves. Accepted: the overlay is below
     * `lg` and the ring closes on the next pixel of movement.
     */
    const onOver = (event: PointerEvent) => {
      toneRef.current = toneOf(event.target)
      apply()
    }

    const onDown = () => {
      pressedRef.current = true
      apply()
    }

    /**
     * Release is on the window and covers `pointercancel` as well, because the
     * press does not have to end where it started: dragging off a button and
     * letting go there, or having the gesture taken away by a scroll, both have
     * to put the ring back. A `pointerup` bound to the element would miss both
     * and leave the ring tightened for the rest of the session.
     */
    const onUp = () => {
      pressedRef.current = false
      apply()
    }

    // Passive throughout: no handler calls `preventDefault`, and saying so
    // keeps `pointermove` off the blocking path during a scroll.
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerover', onOver, { passive: true })
    window.addEventListener('pointerdown', onDown, { passive: true })
    window.addEventListener('pointerup', onUp, { passive: true })
    window.addEventListener('pointercancel', onUp, { passive: true })

    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerover', onOver)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
    }
    // `placed` is in here, so this re-subscribes exactly once in a session —
    // the swap is synchronous and no event can fall between the two listeners.
    // The alternative is a ref shadowing the state, which is two sources of
    // truth for one fact and a worse trade than one listener swap.
  }, [enabled, placed, x, y, dotScale, ringSize, ringOpacity, ink])

  if (!enabled || !placed) return null

  return (
    <motion.div
      // Decorative in the strictest sense: it reports nothing that is not
      // already reported by the element underneath it.
      aria-hidden="true"
      // A handle for finding the dot from outside. Note it does NOT match the
      // `[data-cursor]` selector above — an attribute selector matches the
      // whole name, so `data-cursor-dot` is a different attribute and the dot
      // cannot mark itself as something to open a ring over.
      data-cursor-dot=""
      /**
       * `pointer-events-none` is the whole of "never blocks a click", and it is
       * on the ROOT so it is inherited by both layers — the ring is 44px across
       * and would otherwise be a 44px hole in the page. It also keeps the dot
       * out of `onOver`'s own reckoning: `event.target` can never be one of
       * these elements, so the ring cannot see itself and latch open.
       *
       * `fixed` is why there is no scrollbar and no layout shift at any width:
       * a fixed element is out of flow, so it reserves nothing, and it is
       * excluded from the viewport's scrollable overflow region — so neither
       * layer can widen the document by tracking the pointer to the far edge.
       * The two layers are `absolute` INSIDE it, which is also why this element
       * can be 0×0: both children are out of its flow, and a fixed element is a
       * containing block for them.
       *
       * `z-100` clears the mobile overlay's `z-50`, which is the highest thing
       * on the site. The dot is above everything by definition — it is the
       * pointer, and the pointer is never behind the page.
       */
      className="pointer-events-none fixed top-0 left-0 z-100"
      style={{ x, y }}
    >
      {/* LAYER 1 — the resting dot. Scales to 0 when the ring takes over. */}
      <motion.span
        data-cursor-dot-fill=""
        className="bg-jb-500 absolute block rounded-full"
        style={{
          width: DOT,
          height: DOT,
          left: -DOT / 2,
          top: -DOT / 2,
          scale: dotScale,
        }}
      />

      {/*
        LAYER 2 — the ring.

        ── WHY THIS IS A SECOND ELEMENT AND NOT THE DOT RESTYLED ─────────────
        Because one element cannot be both. The dot is a filled 12px circle and
        the ring is a 44px outline; a single element would have to animate
        `background`, `border-width` and size together, and it would spend the
        whole transition being neither thing. Two layers let each be exactly
        what it is and cross-fade at the one diameter they share — `RING_CLOSED`
        is `DOT`, so the swap happens with both at 12px and there is no seam.

        ── WHY THIS LAYER ANIMATES ITS BOX AND NOT ITS TRANSFORM ────────────
        THIS IS THE WHOLE REASON THE RING IS SIZED IN PIXELS. `scale` multiplies
        the line along with the geometry: a 1.5px line on an element scaled from
        12/44 to 1 renders at 0.4px closed and 1.5px open, so the ring appears
        to draw itself thicker as it opens. Animating `width`/`height` leaves
        the line at a literal 1.5px at every frame, because nothing is ever
        scaled.

        ── non-scaling-stroke WAS TRIED FIRST, AND IT DOES NOT WORK HERE ─────
        The obvious fix is an SVG circle with `vector-effect:
        "non-scaling-stroke"`, which opts a stroke out of its transform. It was
        built that way and then measured in Chrome — the structure rendered at
        scale 0.3 and the line counted in device pixels at 4× — and it came out
        at 0.45px, identical to the control with the vector-effect removed. It
        compensates for transforms inside the SVG's own coordinate system, NOT
        for a CSS transform on an HTML ancestor, which is what a motion value on
        a wrapping <span> is. Do not reinstate it on the strength of the spec
        text; the same measurement is two minutes' work.

        `outline` and `box-shadow` spread scale with a transform too, so they
        are no better. Animating the box is the only option that is exactly
        right, and the cost is a layout pass on one out-of-flow element for
        ~420ms — nothing reflows around it, because nothing is in its flow.

        ── CENTRING WITHOUT A SECOND MOTION VALUE ───────────────────────────
        `translate: -50% -50%` is a CONSTANT, and a percentage translate
        resolves against the element's own box — so the ring stays centred on
        the pointer as its width and height animate, with nothing to keep in
        step. Doing it with `left`/`top` would mean two more springs carrying
        `-size / 2` and a chance for them to disagree mid-flight.
      */}
      <motion.span
        data-cursor-dot-ring=""
        className="absolute top-0 left-0 block rounded-full"
        style={{
          width: ringSize,
          height: ringSize,
          boxShadow: shadow,
          opacity: ringOpacity,
          translate: '-50% -50%',
        }}
      />
    </motion.div>
  )
}
