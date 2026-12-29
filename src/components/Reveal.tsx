'use client'

import { motion, useReducedMotion, type Variants } from 'motion/react'
import { Children, isValidElement, type ElementType, type ReactNode } from 'react'

/**
 * Nearly all the motion on the site. Content fades in and rises as it enters
 * the viewport, once — no hover animations.
 *
 * THREE THINGS ARE NOT REVEALS, all of them scroll-linked, and each argues its
 * own case where it lives:
 *
 *   - the thread behind the process numbers, which reports the scroll position
 *     and so has to follow it (`sections/ProcessThread.tsx`)
 *   - the hero's photograph, which zooms and lags as the hero leaves
 *     (`sections/HeroPhoto.tsx`) — the one parallax on the site
 *   - the hero's text stack, which fades out on the way to the header
 *     (`sections/HeroText.tsx`)
 *
 * The last two are both the hero LEAVING, which is the general shape of the
 * exception: a reveal is an arrival, and it happens once. Anything else that
 * wants to follow the scroll belongs here first, as a reveal, and has to say
 * why a reveal will not do.
 *
 * `whileInView` replaces the hand-rolled IntersectionObserver this used to run.
 * `viewport.margin` is the same -10% that held the reveal until the element was
 * a little way in, rather than triggering on the single pixel that clips the
 * viewport edge.
 *
 * ── TWO MODES ─────────────────────────────────────────────────────────────
 * Default: the whole subtree animates as one element. Right for a section that
 * is a single unit of content — a paragraph, a quote.
 *
 * `stagger`: each DIRECT CHILD animates in sequence, 90ms apart. A section
 * made of repeated items (three columns, four cards) reads as dead when the
 * whole block slides as one rectangle; the offset between items is what makes
 * the movement legible.
 *
 * In stagger mode each child is re-created as its own motion equivalent —
 * `<article>` becomes `motion.article`, same tag, same props, same position.
 * It is NOT wrapped in an extra element, and that matters: these children are
 * usually grid items carrying their own track placement (`md:col-span-7` on
 * Work's cards). A wrapper would become the grid item instead and the
 * placement would apply to the wrong box. So the caller puts the grid on
 * Reveal itself via `className`, and the items stay Reveal's direct children.
 *
 * ── REDUCED MOTION ────────────────────────────────────────────────────────
 * `useReducedMotion()` short-circuits the animation, but note HOW. The
 * obvious spelling — varying `initial` by the hook — is wrong, and measurably
 * so:
 *
 *   The server cannot read a media query, so it always renders the un-reduced
 *   branch and emits `opacity: 0` inline. A reduced-motion client that then
 *   renders a different initial state disagrees with that markup. React
 *   reports "some attributes of the server rendered HTML didn't match... This
 *   won't be patched up" — and it means it. The inline `opacity: 0` stays on
 *   the element, Motion never touches it again, and every section is invisible
 *   forever. Verified by deleting the CSS rule below: all seven went to 0.
 *
 * So the `hidden` variant is identical in both branches, which keeps server
 * and client in agreement and keeps hydration clean. Only the transition
 * differs — reduced motion lands on `shown` with `duration: 0` and no stagger,
 * via `animate` rather than `whileInView` so it does not wait for a scroll
 * that may never come.
 *
 * The CSS in `globals.css` is still not redundant. It covers the window
 * before hydration, where no JS has run and the markup is still `opacity: 0`;
 * and it re-evaluates when the OS setting is flipped with the tab open, which
 * this hook does not — it is `useState(current)` with no subscription.
 */

/** The published easing. A tuple, not `as const` — Motion wants it mutable. */
export const EASE: [number, number, number, number] = [0.16, 1, 0.3, 1]
const DISTANCE = 32
export const DURATION = 0.7
const STAGGER = 0.09

/**
 * With JS off nothing ever animates in, so the elements would keep the inline
 * `opacity: 0` Motion server-rendered and the section would be blank. This puts
 * it back.
 *
 * Rendered as a SIBLING of the animated container, never a child. The container
 * is sometimes a <dl> — whose content model allows only dt/dd/div — and
 * sometimes a grid, where a stray child is a stray cell. The style selector is
 * global, so it works from anywhere in the document, and more than one copy on
 * the page is harmless.
 *
 * `dangerouslySetInnerHTML` rather than JSX children: a browser with scripting
 * *enabled* parses <noscript> contents as raw text, so React would find a text
 * node where it expected a <style> element and report a hydration mismatch.
 * Setting the HTML directly opts the subtree out of hydration entirely.
 *
 * Both `translate` and `transform` are reset: Motion writes `transform`,
 * Tailwind v4 animates `translate`, and this file has been through both.
 *
 * `[data-headline]` and `[data-line]` are the hero's heading and the lines
 * inside it, whose moving parts are grandchildren of the container rather than
 * direct children — see `sections/HeroText.tsx`. They are listed by their own
 * attributes rather than widening this to `[data-reveal] *`, and the reason is
 * a general one, not the one it used to be: this rule resets `transform`, and
 * any descendant that holds a transform as its RESTING state — the CTA's
 * underline used to be `scale-x-0` until hover, before it became a filled
 * button — would be pinned open by a blanket reset. Enumerating the moving
 * parts is what keeps that from being a trap for the next one. Same reasoning
 * as the reduced-motion rule in `globals.css`, which carries the same selector
 * list.
 *
 * `[data-headline]` was the trap: it is the box the lines live in, it carries
 * its own `variants` and therefore its own server-rendered `opacity: 0`, and it
 * was missed when `[data-line]` was added — so with scripting off the whole
 * headline stayed invisible while everything around it came back. Adding a
 * moving part here means adding it in `globals.css` too.
 *
 * ── THE FOUR THAT CAME WITH THE ABOUT SECTION ─────────────────────────────
 * `[data-line]` covers the section opening sentences as well as the hero: that
 * is the hero's attribute on the hero's gesture, reused rather than renamed —
 * see `OpeningSentence`. The others are new:
 *
 *   [data-lit]       the words of the introduction's first paragraph, which are
 *                    server-rendered at the muted end of their scroll range
 *   [data-drift]     the introduction's photograph, lagging the page
 *   [data-settle]    the same photograph's zoom
 *   [data-uncover]   the frame that photograph uncovers out of, and THE FIRST
 *                    ENTRY HERE THAT IS NOT A TRANSFORM OR AN OPACITY
 *
 * That last one is why there are now two rules in this style block instead of
 * one. `clip-path: inset(100% 0% 0% 0%)` is server-rendered inline, and it does
 * not dim the photograph — it removes it. Without the reset a visitor with
 * scripting off gets an empty column where the image should be, which is the
 * worst failure any of these selectors has ever been standing in front of.
 *
 * The one part listed THERE and not here is the hero's `[data-tilt]`, and the
 * asymmetry is the rule rather than an exception to it: a selector earns its
 * place in each list by what that list is for. This one puts back a state the
 * SERVER rendered, and the tilt has none — it rests flat and is only ever moved
 * by a pointer, which with scripting off cannot happen. The reduced-motion rule
 * is for a preference that can change after hydration, which is a case the tilt
 * does have.
 */
export function RevealFallback() {
  return (
    <noscript
      data-reveal-fallback=""
      dangerouslySetInnerHTML={{
        __html:
          '<style>[data-reveal],[data-reveal] > *,[data-headline],[data-line],[data-lit],[data-drift],[data-settle]{opacity:1!important;translate:none!important;transform:none!important}[data-uncover]{clip-path:none!important}noscript[data-reveal-fallback]{display:none}</style>',
      }}
    />
  )
}

/** `hidden` is byte-identical across both branches. See the note above. */
const item = (instant: boolean): Variants => ({
  hidden: { opacity: 0, y: DISTANCE },
  shown: {
    opacity: 1,
    y: 0,
    transition: instant ? { duration: 0 } : { duration: DURATION, ease: EASE },
  },
})

const container = (instant: boolean, delay: number): Variants => ({
  hidden: {},
  shown: {
    transition: {
      staggerChildren: instant ? 0 : STAGGER,
      delayChildren: instant ? 0 : delay,
    },
  },
})

/**
 * Re-creates each direct child as its motion counterpart so it can carry
 * variants. Anything that is not an intrinsic element — a string, a component
 * — is passed through untouched rather than silently dropped.
 */
function asMotionChildren(children: ReactNode, variants: Variants) {
  return Children.map(children, (child) => {
    if (!isValidElement(child) || typeof child.type !== 'string') return child
    const Tag = (motion as unknown as Record<string, ElementType | undefined>)[
      child.type
    ]
    if (!Tag) return child
    return <Tag {...(child.props as object)} variants={variants} />
  })
}

export default function Reveal({
  children,
  className,
  delay = 0,
  stagger = false,
  as = 'div',
}: {
  children: ReactNode
  className?: string
  /** Seconds, before the first child moves. */
  delay?: number
  /** Animate direct children in sequence instead of the block as one. */
  stagger?: boolean
  /**
   * The container's tag, for the sections whose content has a list semantic
   * the stagger must not break: `dl` for Numbers' figures, `ol` for Process's
   * steps. The items have to stay direct children — both content models reject
   * a wrapper — which is exactly what stagger mode already guarantees.
   */
  as?: 'div' | 'dl' | 'ol'
}) {
  const shouldReduceMotion = useReducedMotion() ?? false
  const Container = motion[as]

  // Reduced motion lands on the resting state on mount: `animate`, not
  // `whileInView`, and no transition.
  const trigger = shouldReduceMotion
    ? { animate: 'shown' as const }
    : {
        whileInView: 'shown' as const,
        viewport: { once: true, margin: '-10% 0px' },
      }

  return (
    <>
      <RevealFallback />

      {stagger ? (
        <Container
          data-reveal=""
          className={className}
          initial="hidden"
          variants={container(shouldReduceMotion, delay)}
          {...trigger}
        >
          {asMotionChildren(children, item(shouldReduceMotion))}
        </Container>
      ) : (
        <Container
          data-reveal=""
          className={className}
          initial="hidden"
          variants={item(shouldReduceMotion)}
          transition={shouldReduceMotion ? undefined : { delay }}
          {...trigger}
        >
          {children}
        </Container>
      )}
    </>
  )
}
