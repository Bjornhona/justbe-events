'use client'

import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react'

import { EASE } from '@/components/Reveal'

/**
 * The curtain: a sheet of `--color-paper` with the logo in the middle, covering
 * the page and sliding up off the top of it.
 *
 * ── ONCE PER VISIT, AND WHAT THAT HAS TO MEAN ─────────────────────────────
 * An opening is a greeting, and a greeting repeated is an obstacle. So it plays
 * on the first page of a visit and never again: `sessionStorage`, which is
 * per-tab and cleared when the tab closes, so the next visit gets one and this
 * one does not get a second.
 *
 * Reloads are included in "never again" on purpose, and that is what makes
 * `sessionStorage` the right store rather than a ref or a module variable —
 * both of those are new on every load, so a reader who refreshes would sit
 * through it again. `localStorage` would be the opposite mistake: a greeting
 * nobody ever sees twice, including the visitor who comes back next month.
 *
 * The write happens the moment it is decided to play, not when the animation
 * ends. A second page navigated to mid-slide must still skip it.
 *
 * ── THREE THINGS IT MUST NOT DO ───────────────────────────────────────────
 * It must not block clicks: `pointer-events-none`, always, so the page under it
 * is live even while it is covered. The header's links and the hero's button
 * are reachable from the first frame.
 *
 * It must not exist without JavaScript. `null` on the server and on the first
 * client render, and only then a state change — which is also what keeps
 * hydration honest, since the server and the client's first pass agree on
 * nothing being there. A reader with scripting off gets the page, with no sheet
 * of paper over it and no way to move one.
 *
 * It must not run under Reduce Motion, where a full-screen panel travelling the
 * height of the viewport is exactly what the preference is asking not to see.
 * The page simply starts.
 *
 * ── WHERE IT IS RENDERED ──────────────────────────────────────────────────
 * As a SIBLING of the hero's <section>, never inside it, and both reasons are
 * about containment. `overlay` makes the section `isolate`, so a `z-60` child
 * would be stacked inside the section and could not paint over a `z-50` header
 * that lives in the root context. And the hero's text box carries
 * `perspective: 1200px` for the cursor tilt, which makes it a containing block
 * for `position: fixed` descendants — a curtain in there would be sized to the
 * headline rather than to the window. See `Hero`, which renders it.
 *
 * The logo arrives as `children` rather than being imported here: `Logo` inlines
 * about 14KB of path data, and taking it as a prop keeps that in the server's
 * payload instead of adding it to the bundle this client component ships.
 */

/** Per-tab, and namespaced like the theme's key — `localStorage` on this origin
 *  is shared with `/studio`, and the habit is worth keeping in both stores. */
const SEEN_KEY = 'b-events-opening'

/** It holds, then it leaves. 0.4s of stillness is enough to register as a page
 *  of its own rather than as a flash of white, and 0.9s is a slow enough exit
 *  to read as a curtain rather than as a wipe. */
const HOLD = 0.4
const SLIDE = 0.9

/**
 * Has this visit already had its opening?
 *
 * A browser can refuse `sessionStorage` outright — Safari does, in some privacy
 * modes, by throwing on access rather than by returning null. The safe answer
 * when the question cannot be asked is YES: a reader who gets no curtain has
 * missed a flourish, and one who gets it on every page has been handed a tax.
 */
function alreadySeen() {
  try {
    return window.sessionStorage.getItem(SEEN_KEY) === '1'
  } catch {
    return true
  }
}

function markSeen() {
  try {
    window.sessionStorage.setItem(SEEN_KEY, '1')
  } catch {
    // Refused, which `alreadySeen` already reads as "seen".
  }
}

/**
 * Whether this page load still owes the reader an opening, as an external store
 * rather than as a `useState` set from an effect.
 *
 * ── WHY A STORE AND NOT AN EFFECT ─────────────────────────────────────────
 * The question has two answers by design: on the server and during hydration it
 * must be NO, so that the markup agrees with itself and a reader with scripting
 * off is left alone; once the client owns the tree it is whatever
 * `sessionStorage` says. `useSyncExternalStore` is built for exactly that split
 * — `getServerSnapshot` for the first, `getSnapshot` for the rest — where the
 * `useState` + `useEffect` spelling of it is the cascading render React's own
 * lint rule asks not to write.
 *
 * ── WHY THE ANSWER IS CACHED HERE AND NOT READ LIVE ───────────────────────
 * Because the component writes the flag the moment the curtain starts: read
 * live, a re-render one frame later would answer "seen already" and unmount a
 * curtain that is still halfway up the screen. The module remembers the answer
 * it gave, and only `consume()` — called when the curtain leaves, or when it is
 * unmounted mid-flight by a navigation — changes it. That is also what stops a
 * client-side route change and back from replaying it: `sessionStorage` has the
 * long answer, this has the one for the current page load.
 *
 * Nothing ever notifies, so `subscribe` hands back a no-op unsubscribe. All
 * three are module constants: a new function identity on every render would
 * have React re-subscribing forever.
 */
let owed: boolean | null = null

const subscribe = () => () => {}
const notOwed = () => false

function stillOwed() {
  if (owed === null) owed = !alreadySeen()
  return owed
}

function consume() {
  owed = false
}

export default function HeroOpening({ children }: { children: ReactNode }) {
  const shouldReduceMotion = useReducedMotion() ?? false
  const [done, setDone] = useState(false)
  const play = useSyncExternalStore(subscribe, stillOwed, notOwed)

  const showing = play && !shouldReduceMotion && !done

  useEffect(() => {
    if (!showing) return

    // Marked when it STARTS, not when it ends: a second page opened mid-slide
    // must already know not to do this again.
    markSeen()

    // And the page load's own answer is spent when this stops showing — which
    // is either the animation finishing or a navigation taking the hero away
    // mid-slide. Both mean the same thing: this visit has had its opening.
    return consume
  }, [showing])

  if (!showing) return null

  return (
    <motion.div
      aria-hidden="true"
      className="bg-paper pointer-events-none fixed inset-0 z-60 flex items-center justify-center"
      // `y` only, so the whole thing is one compositor-driven transform. It
      // never fades: a curtain that dissolves is a transition, and a curtain
      // that leaves is an opening.
      initial={{ y: 0 }}
      animate={{ y: '-100%' }}
      transition={{ delay: HOLD, duration: SLIDE, ease: EASE }}
      // Off the DOM once it is off the screen. It is `pointer-events-none`, so
      // leaving it would cost nothing but a fixed layer the compositor keeps
      // around for the rest of the session.
      onAnimationComplete={() => setDone(true)}
    >
      {children}
    </motion.div>
  )
}
