'use client'

import {
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  type MotionValue,
} from 'motion/react'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'

/**
 * The thread behind the process numbers, and the numbers themselves — two
 * exports because they share a measurement and nothing else should see it.
 *
 * ── THE FIRST SCROLL-LINKED EFFECT ON THE SITE ────────────────────────────
 * `Reveal` says the site has no scroll-linked motion, and until this it did
 * not. The exception is narrow and worth stating: everything else on the page
 * is a reveal, which is a thing that happens ONCE as you arrive at it. This is
 * a position indicator — it has to track the scroll continuously because what
 * it reports IS the scroll. There is no version of "how far through the process
 * am I" that fires once and stops.
 *
 * It was the only one until the hero got its exit — a photograph that zooms and
 * lags, and a text stack that fades out before it reaches the header (see
 * `HeroPhoto` and `HeroText`). Those two are the hero LEAVING; this one is a
 * readout. The three are the whole list, and `Reveal` keeps it.
 *
 * This one is still not parallax: nothing here moves at a rate other than the
 * page's, and nothing moves at all. A line gets longer.
 *
 * ── WHY IT IS A CONTEXT AND NOT A PROP ────────────────────────────────────
 * `Process` is a Server Component and the rows are server-rendered — they carry
 * the translated titles and bodies, and none of that should cross into the
 * client bundle to light a number teal. So the provider wraps the server's
 * children, and only the numbers themselves are client components. The rows,
 * the headings and the copy stay on the server.
 *
 * The context carries a MotionValue rather than a number, which is the point:
 * `ProcessThread` does not re-render on scroll, the fill is written straight to
 * the DOM by Motion, and each number re-renders exactly once — on the frame it
 * lights.
 */

type Thread = {
  /** 0 when the fill has not started, 1 when it has reached the last number. */
  progress: MotionValue<number>
  /** Where each number sits along the track, 0–1, index-aligned with the rows. */
  stops: readonly number[]
}

const ThreadContext = createContext<Thread | null>(null)

/**
 * The positions before anything has been measured — evenly spaced, which is
 * very nearly right and wrong in a way nobody can see for the one frame it is
 * on screen. Rows are not equal heights (a two-line body and a four-line body
 * differ by around 50px of a 250px row), so these are replaced by the real
 * measurement in the mount effect. They exist so that a number has a stop to
 * compare against before that happens, rather than a hole.
 */
function evenStops(count: number): number[] {
  if (count < 2) return [0]
  return Array.from({ length: count }, (_, index) => index / (count - 1))
}

const clamp01 = (n: number) => (n < 0 ? 0 : n > 1 ? 1 : n)

/**
 * Sub-pixel slack on "the fill has reached this number".
 *
 * The last number's stop is exactly 1, and the progress only reaches exactly 1
 * if the scroll lands exactly on the pixel that puts that number's centre on
 * the viewport's centre. Scroll positions are quantised to device pixels and
 * the viewport's own centre is a half-pixel on an odd height, so in practice it
 * arrives at 0.9996 and stops there — leaving the thread fully drawn and the
 * number it was drawn to reach still grey, which is the one frame of this whole
 * effect anybody would notice.
 *
 * Two thousandths of a track that runs around 1500px is about three pixels of
 * scroll. Small enough that no number lights early by any visible amount, large
 * enough to absorb the rounding.
 */
const REACHED = 0.002

/**
 * How far `el` sits below `root`, in layout pixels.
 *
 * Walking the `offsetParent` chain rather than reading one `offsetTop`, and the
 * reason is specific: `Reveal` animates each row with a transform, and Chrome
 * returns a transformed ancestor from `offsetParent` even though it is not
 * positioned. So a number's `offsetTop` is measured from its own <li> and comes
 * back as half a line box for every row on the page — the same number six
 * times, which is exactly as broken as it sounds and silent in every way.
 *
 * Summing the chain is immune to that, and to the transform itself: `offsetTop`
 * is a layout quantity and a transform repaints without relaying out, so this
 * reads the same before, during and after the reveal.
 */
function offsetWithin(el: HTMLElement, root: HTMLElement): number {
  let y = 0
  let node: HTMLElement | null = el

  while (node && node !== root) {
    y += node.offsetTop
    node = node.offsetParent as HTMLElement | null
  }

  return y
}

export function ProcessThread({
  count,
  children,
}: {
  count: number
  children: ReactNode
}) {
  const wrapper = useRef<HTMLDivElement>(null)
  const progress = useMotionValue(0)
  const shouldReduceMotion = useReducedMotion() ?? false

  // The track's own geometry, held twice on purpose: in state because the
  // element's `top` and `height` are rendered from it, and in a ref because
  // `update` runs on every scroll frame and must not close over a stale copy
  // or re-subscribe each time it changes.
  const geometry = useRef<{ top: number; height: number } | null>(null)
  const [box, setBox] = useState<{ top: number; height: number } | null>(null)
  const [stops, setStops] = useState<readonly number[]>(() => evenStops(count))

  const { scrollY } = useScroll()

  /**
   * The acceptance criterion, written as arithmetic: the fill reaches the last
   * number at the moment that number reaches the middle of the viewport.
   *
   * `getBoundingClientRect` on every scroll frame rather than a cached page
   * offset — one rect read on one element, which is what Motion's own
   * `useScroll` does internally. The cached version would go stale the moment
   * anything ABOVE this section changed height, which on this page means a lazy
   * image in `Work`, a font swap, or the hero resolving from `bare` to
   * `overlay`. None of those resize this element, so no observer would catch
   * them; reading the rect means there is nothing to catch.
   */
  const update = useCallback(() => {
    // Pinned full in the two cases where there is no thread to follow: reduced
    // motion, where the finished state IS the state; and a single step, which
    // has no second number to run to. Both want every number lit, and pinning
    // the progress is how they get it — the numbers light through the ordinary
    // path rather than through a special case of their own.
    if (shouldReduceMotion || count < 2) {
      progress.set(1)
      return
    }

    const node = wrapper.current
    const geom = geometry.current
    if (!node || !geom) return

    const trackTop = node.getBoundingClientRect().top + geom.top
    const viewportCentre = window.innerHeight / 2
    progress.set(clamp01((viewportCentre - trackTop) / geom.height))
  }, [count, progress, shouldReduceMotion])

  /**
   * Where the numbers are. Both the track's extent and each number's stop come
   * out of this one pass, because they are the same measurement: the track runs
   * from the centre of the first number to the centre of the last, so the first
   * stop is 0 and the last is 1 by construction, whatever the row heights do.
   * Four steps and eight both fall out of it with no constant to keep in step.
   *
   * Layout offsets, NOT `getBoundingClientRect`. The rows are inside `Reveal`,
   * which slides each one up 32px as it enters — a transform, which moves the
   * painted box and leaves the layout box where it was. `offsetWithin` reads the
   * layout box, so this measurement is the same whether it is taken before,
   * during or after the reveal. The rect would have been whatever the animation
   * happened to be doing at the time.
   *
   * `offsetHeight` is the number's line box and not its grid cell because
   * `StepNumber` carries `self-start` — a grid item stretches to its row by
   * default, which would have put this "centre" halfway down a row of body copy
   * instead of through the digits.
   */
  const measure = useCallback(() => {
    const node = wrapper.current
    if (!node) return

    const numbers = Array.from(
      node.querySelectorAll<HTMLElement>('[data-process-number]'),
    )
    if (numbers.length < 2) return

    const centres = numbers.map(
      (n) => offsetWithin(n, node) + n.offsetHeight / 2,
    )
    const top = centres[0]
    const height = centres[centres.length - 1] - top

    // Below `md` the numbers sit above their titles in one column and the
    // thread is not rendered; a zero or negative span also means the section is
    // display:none somewhere. Either way there is nothing to measure.
    if (height <= 0) return

    geometry.current = { top, height }
    setBox({ top, height })
    setStops(centres.map((centre) => (centre - top) / height))
    update()
  }, [update])

  useEffect(() => {
    measure()
    // Again, and not redundantly: `measure` bails out before it reaches its own
    // call to this when there is nothing to measure — one step, or a section
    // that is display:none — and those are exactly the cases where the progress
    // still has to be pinned.
    update()

    const node = wrapper.current
    if (!node) return

    // Catches everything that moves the numbers relative to each other: the
    // viewport changing width, the display face arriving, a body text reflow.
    // All of them change this element's own height, so one observer covers them.
    const observer = new ResizeObserver(measure)
    observer.observe(node)

    // The geometry is unaffected by a height-only viewport change, but the
    // viewport centre that `update` measures against is not.
    window.addEventListener('resize', update, { passive: true })

    return () => {
      observer.disconnect()
      window.removeEventListener('resize', update)
    }
  }, [measure, update])

  useMotionValueEvent(scrollY, 'change', update)

  const thread = useMemo(() => ({ progress, stops }), [progress, stops])

  return (
    <ThreadContext value={thread}>
      {/* `relative` is the numbers' `offsetParent` and the track's containing
          block; `isolate` is what keeps the track's `-z-10` from escaping and
          sliding behind the section's own background. */}
      <div ref={wrapper} className="relative isolate">
        {count >= 2 && (
          <div
            aria-hidden="true"
            // NOT RENDERED BELOW md. On a phone the number sits above its own
            // title in a single column, so a vertical line through the stack
            // would run through the copy and connect nothing — the steps are
            // already in one column and already in order.
            //
            // The offset is the centre of a two-digit tabular number — one
            // digit across, less the one unit of `--text-h2`'s -0.02em tracking
            // that sits between them. In `em`, so it rides `--text-h2` from the
            // 36px floor to the 72px ceiling with no second clamp and nothing to
            // re-measure; `text-h2` is therefore load bearing here, not
            // decoration.
            //
            // ── WHY 0.58em AND NOT 1ch ────────────────────────────────────────
            // This read `calc(1ch - 0.02em)`, which was the same statement in
            // the font's own units and is no longer true of the font. `ch` is
            // the advance of "0" as the face draws it BY DEFAULT, and Bodoni
            // Moda's default figures are proportional: "0" is 0.6195em while
            // "1" is 0.4345em. `tabular-nums` is what makes the numbers line up
            // in a column, and under it every digit is 0.58em — but Chrome
            // computes `ch` from the default glyph and ignores the feature, so
            // `1ch` overshot the gap by 0.04em (2.8px at the ceiling). Measured
            // in the browser: with these classes the boundary between "0" and
            // "1" falls at 0.5601em, which is 0.58 - 0.02 exactly.
            //
            // So the number is the face's TABULAR digit advance. Re-measure it
            // if the display face changes again — `font-display` and
            // `tabular-nums` below no longer feed the arithmetic, but they keep
            // this element's box identical to the number's own, which is what
            // makes the two comparable at all.
            className="font-display text-h2 pointer-events-none absolute -z-10 hidden w-px tabular-nums md:block left-[calc(0.58em-0.02em)]"
            style={{ top: box?.top ?? 0, height: box?.height ?? 0 }}
          >
            {/* Unfilled. The same hairline every border on the site uses, and
                deliberately faint — it is the part you have not reached. */}
            <div className="bg-line absolute inset-0" />

            {/* Filled. The ONLY bronze on the site — see the token block in
                globals.css, which is also where the rule against a second one
                is written down. It is warm against the teal rather than more of
                it, which is what stops a line that follows you down the page
                reading as another piece of brand furniture.

                It does not take a `dark:`. `bronze-500` is the role and `.dark`
                remaps it onto the lifted `bronze-400`, so this is 3.28:1 on the
                light theme and 7.48:1 on the dark one, written once.

                `scaleY` from a `transform-origin: top`, so the growth is a
                compositor transform rather than a height animation that would
                lay the page out again sixty times a second. */}
            <motion.div
              data-thread-fill=""
              className="bg-bronze-500 absolute inset-0 origin-top"
              style={{ scaleY: progress }}
            />
          </div>
        )}

        {children}
      </div>
    </ThreadContext>
  )
}

/**
 * One step's number. A Client Component so it can watch the fill go past; the
 * row around it, and every word in it, stays on the server.
 *
 * ── LIT IS LATCHED ────────────────────────────────────────────────────────
 * The fill tracks the scroll in both directions — it is a position indicator,
 * and one that only ever grew would stop indicating anything on the way back
 * up. A number does not: once lit it stays lit. The two are different claims.
 * The fill says "you are here"; a teal number says "you have read this", and
 * un-reading it as you scroll back over your own path is noise.
 */
export function StepNumber({ index }: { index: number }) {
  const thread = useContext(ThreadContext)

  // Hooks cannot be conditional, so a number used outside the provider needs a
  // MotionValue of its own to subscribe to — and, since nothing will ever move
  // it, starts lit rather than stranded at `ink-muted` forever.
  const orphan = useMotionValue(0)
  const progress = thread?.progress ?? orphan
  const stop = thread?.stops[index] ?? 0

  // `false` on the server and on the client's first render, whatever the motion
  // preference — see the hydration note in `Reveal`, which is the same trap:
  // branching the initial markup on `useReducedMotion` is what leaves elements
  // stuck in their server-rendered state forever.
  //
  // There is no reduced-motion branch here at all, and that is deliberate.
  // `ProcessThread` pins the progress to 1 in that case, so every number lights
  // through the line below like any other — one path, not two. The frame before
  // that happens is covered by the rule in globals.css.
  const [lit, setLit] = useState(() => thread === null)

  useMotionValueEvent(progress, 'change', (value) => {
    // `value > 0` as well, because the first number's stop is 0 and the
    // progress is clamped at 0 for the whole approach to the section. Without
    // it, step 01 would be lit from the top of the page — before the thread it
    // is supposed to be lit BY has drawn a single pixel.
    if (!lit && value > 0 && value >= stop - REACHED) setLit(true)
  })

  return (
    <p
      aria-hidden="true"
      data-process-number=""
      className={[
        // `leading-none` so the figure's own line box does not push the title
        // off its top edge on desktop: `--text-h2` carries a 1.05 line height,
        // which at the 72px ceiling is 4px of space above the digits that the
        // title does not have.
        //
        // `self-start` changes nothing you can see and one thing the thread
        // depends on. A grid item stretches to its row by default, so this box
        // was as tall as the body copy beside it with the digits sitting at the
        // top of it — `offsetHeight / 2` in `ProcessThread` would have found the
        // middle of the paragraph next door rather than the middle of the
        // number. With `self-start` the box is the line box, which is the thing
        // the thread has to run through.
        'font-display text-h2 leading-none tabular-nums md:col-span-2 md:self-start',
        // 500ms is the lift — long enough to read as a change of state rather
        // than a step, short enough that a number is not still warming up while
        // the fill is two rows past it. Written out, not built from a constant:
        // Tailwind scans source text for class names, so a template literal
        // would emit no CSS at all and the colour would snap.
        'transition-colors duration-500 ease-out motion-reduce:transition-none',
        // The unlit state only exists where the thread does. Below `md` there is
        // nothing to pass the number, so it is simply the teal it has always
        // been — not a figure greyed out forever waiting for a line that is
        // never drawn.
        lit ? 'text-jb-600' : 'text-jb-600 md:text-ink-muted',
      ].join(' ')}
    >
      {String(index + 1).padStart(2, '0')}
    </p>
  )
}
