import type { ComponentProps, ReactNode } from 'react'

import { Link } from '@/i18n/routing'

/**
 * The filled brand button. Two on the site — the hero's CTA and the contact
 * form's submit — and they are now the same object rather than two that merely
 * looked alike.
 *
 * ── NO `'use client'`, AND THAT IS THE DESIGN ──────────────────────────────
 * Every state here is CSS: hover, press, focus and reduced motion. Nothing
 * reads the pointer and nothing holds state, so this file imposes no client
 * boundary on whoever renders it — which matters, because `Hero` is an async
 * Server Component and a Motion-driven button would have dragged it (and the
 * Sanity fetch in it) across to the client for a 600ms flourish.
 *
 * The sweep is therefore a CSS animation and not `whileHover`, and that is also
 * what makes it cross ONCE. A transition reverses when the pointer leaves — the
 * band would slide back out the way it came, which is not a sweep, it is a
 * pendulum. An animation plays to its end, and on unhover the band is simply
 * returned to its resting position off the left edge.
 *
 * ── WHAT IT TOOK FROM WHICH BUTTON ────────────────────────────────────────
 * Shape and type come from the form's submit (`text-small`, `px-8`, `py-3`).
 * The fill and the focus ring come from the hero's. So the hero's label steps
 * down from `text-body` to `text-small` and the form's surface steps up from
 * jb-700 to jb-500 — in both cases the shared value won, rather than one button
 * keeping a private one.
 *
 * The LABEL has since left both of them. It was `font-semibold tracking-wide`,
 * which is sentence-case Satoshi at a weight nothing else on the page uses; it
 * is the menu's small spaced capitals now, at 13px and weight 500. See `SHELL`.
 *
 * ── CORNERS COME FROM NEITHER ANY MORE ────────────────────────────────────
 * Both buttons were `rounded-sm`. The button is square now, and so is every
 * other box on the site: the form's fields and its checkbox, the two panels,
 * the article images, and every focus ring that used to round its own corners
 * to match what it was drawn around.
 *
 * `rounded-full` survives in exactly three places, and all three are round
 * THINGS rather than rounded boxes — the cursor dot, its hover ring, and the
 * full stop that closes the hero's headline. The logo's mark is an SVG
 * <circle> and was never a radius at all.
 *
 * Nothing else about this button moved: the fill, the hover sweep, the press
 * and the focus ring are untouched, and every contrast figure below still
 * holds, because a corner radius is not a colour.
 *
 * ── THE FILL IS THE SAME IN BOTH THEMES, AND THAT IS A FIX ────────────────
 * `bg-jb-500` with `text-on-brand`, measured at 6.88:1. The form's submit used
 * to be jb-700, which `.dark` maps onto jb-500, so it was #0b7470 on the light
 * theme and #0fb5ae on the dark one and needed `text-paper` plus a
 * `dark:hover:` to stay legible across the swap. jb-500 is the one step `.dark`
 * leaves alone, so there is now one surface, one label colour, and no branch.
 *
 * `--color-on-brand` on jb-700 would have been 3.13:1 and is exactly why the
 * old button could not use it; on jb-500 it is 6.88:1. That ratio is the floor
 * for the whole hover sweep — see `SWEEP` below.
 */

/**
 * The band: a soft-edged gradient the width of the button, resting off the left
 * edge and animated across. `transparent` at both ends rather than a hard
 * rectangle, which is what makes it read as light passing over the surface
 * instead of a block sliding under the label.
 *
 * `animate-sweep` and its keyframes are declared in `globals.css` — a utility
 * rather than an arbitrary value because it is referenced by name here and in
 * the reduced-motion rule there, and those two have to stay in step.
 *
 * ── CONTRAST THROUGH THE SWEEP, THE ONE THING THE BAND COULD BREAK ────────
 * The label is near-black, so a LIGHTER band can only raise contrast; the
 * minimum across the whole animation is the resting fill, not any frame of the
 * band. Over the blend from jb-500 to jb-300:
 *
 *   jb-500 (rest)                   6.88:1
 *   25% / 50% / 75% toward jb-300   7.61 / 8.49 / 9.37
 *   jb-300 (band at full strength) 10.32:1
 *
 * Confirmed against rendered pixels rather than left as arithmetic: the fill
 * was sampled across both buttons at every 10% of the band's travel, in both
 * themes, and ranged from #0fb5ae to #55dad4 with a worst ratio of 6.88:1 — so
 * AA has ~1.5× of headroom at the worst point on the worst frame.
 *
 * The DIRECTION is what guarantees this. A band darker than jb-500 inverts the
 * argument and has to be re-measured: jb-600 is already 4.54:1 and jb-700 is
 * 3.13:1. Lighter only.
 *
 * ── THE GRADIENT IS WRITTEN OUT IN FULL, AND IT HAS TO BE ─────────────────
 * This was first built with the colour interpolated in — a `BAND` constant and
 * a template literal — and the band silently never painted. Tailwind scans the
 * SOURCE TEXT for class names: the literal in the file was
 * `bg-[linear-gradient(…${BAND}…)]`, which is not a utility, and the string the
 * component actually produced at runtime appeared nowhere for the compiler to
 * find. No CSS was generated, `background-image` computed to `none`, and the
 * animation dutifully moved an invisible element for 600ms. Nothing in the
 * markup or the animation looked wrong, which is what made it worth the note.
 *
 * So: no interpolation in a class name, ever. The colour is a `var()` INSIDE
 * the literal, which is fine — that is resolved by the browser, not by Tailwind.
 */
const SWEEP =
  'pointer-events-none absolute inset-0 -translate-x-full ' +
  'bg-[linear-gradient(100deg,transparent_15%,var(--color-jb-300)_50%,transparent_85%)] ' +
  'motion-safe:group-hover:animate-sweep motion-reduce:hidden'

/**
 * Shape, fill and type — everything that does not depend on the ground or on
 * whether the button is animated.
 *
 * `min-h-13` (52px) rather than letting the padding decide, and the number is
 * load bearing in a way it was not before: the cursor ring is a 44px circle
 * drawn around the pointer, so a button shorter than that wears the ring like a
 * collar with the arcs hanging off the top and bottom edges. The form's submit
 * measured 43.5px and did exactly that. 52px leaves 4px of fill above and below
 * the ring. `inline-flex` is what lets `min-height` apply at all, and it is
 * also required here — the hero renders this inside a <p>.
 *
 * `overflow-hidden` clips the band to the button's box. It does NOT clip the
 * focus ring: `outline` is painted outside the border box and is not subject to
 * the element's own overflow.
 *
 * `group` is for the band and the arrow; `isolate` keeps the band's stacking
 * inside the button. The band is rendered BEFORE the label and both are
 * positioned, so paint order puts the label on top without needing a z-index on
 * either.
 */
const SHELL = [
  'group relative isolate inline-flex min-h-13 items-center justify-center gap-2 overflow-hidden px-8 py-3',
  // THE LABEL IS THE MENU'S TYPE — see `MENU_LABEL_CLASS` in
  // `header/sections.ts`, which is the same Satoshi, the same `uppercase` and
  // the same 0.18em. Two deliberate differences: 13px rather than 12px and
  // weight 500 rather than 400, because this is a control rather than
  // navigation and reads at arm's length from the menu, never beside it.
  //
  // WRITTEN OUT RATHER THAN COMPOSED FROM THAT CONSTANT. Spreading it and
  // appending `text-small font-medium` would leave `text-xs`/`text-small` and
  // `font-normal`/`font-medium` fighting, and Tailwind resolves a conflict
  // like that by the order the utilities appear in the generated stylesheet,
  // not the order they appear in the string — so which size won would be a
  // property of the build. Two values are duplicated; neither is a decision
  // this file is free to make differently, and the comment is the link.
  //
  // THE HEIGHT DOES NOT MOVE, which the brief asks for explicitly. `text-small`
  // is unchanged, so the line box is still 19.5px and `min-h-13` (52px) is
  // still what sets the height — the padding never reached it. `uppercase` and
  // the tracking only change the label's WIDTH.
  'font-sans text-small font-medium tracking-[0.18em] uppercase',
  'bg-jb-500 text-on-brand',
  // REDUCED MOTION IS A COLOUR CHANGE AND NOTHING ELSE. The band is removed
  // (`motion-reduce:hidden` above), the arrow does not move and the press does
  // not scale, so this is the only hover feedback left — which is why it exists
  // only in this branch. With motion allowed the sweep and the arrow are the
  // hover state and a third simultaneous change would be noise.
  'motion-reduce:hover:bg-jb-400',
  // The press. `motion-safe` so Reduce Motion keeps the button inert.
  'motion-safe:active:scale-98',
  // NOT `transition-colors`, and this is a trap with a history. In Tailwind v4
  // that shorthand includes `outline-color`, and the outline is `currentColor`
  // until `:focus-visible` matches — so the focus ring did not appear, it faded
  // in from the near-black label colour over 150ms (measured mid-transition at
  // #3d403f). A focus indicator has to be there the instant focus is. Only the
  // two properties that actually animate are listed.
  'transition-[background-color,transform] duration-150',
  // FOCUS. 2px at a 2px offset, so the ring is separated from the fill by a
  // strip of the ground rather than sitting on the brand colour, where a teal
  // ring would be invisible.
  'focus-visible:outline-2 focus-visible:outline-offset-2',
  'disabled:cursor-not-allowed disabled:opacity-60',
].join(' ')

type Common = {
  children: ReactNode
  /**
   * The focus ring is drawn on the GROUND, outside the button, so its colour is
   * the one thing that has to know where the button is sitting.
   *
   * Default is `outline-ink`: ~13:1 on light paper and 14.12:1 on dark.
   * Deliberately NOT `outline-jb-700`, which is the site's focus colour
   * everywhere else — every other control is neutral, this one is filled with
   * the brand step, and under `.dark` jb-700 maps ONTO jb-500, so the ring came
   * out the same teal as the button with 2px of ground between them. It cleared
   * 1.4.11 and still read as a decorative double border rather than as focus.
   *
   * `onImage` is the hero's third state, where the button sits on a photograph:
   * the ring has to be light, and the scrim does not invert, so the light
   * colour is `paper` on the light theme and `ink` on the dark one.
   */
  onImage?: boolean
}

type AsLink = Common & {
  href: ComponentProps<typeof Link>['href']
  type?: never
  disabled?: never
}

type AsButton = Common & {
  type: 'submit' | 'button'
  disabled?: boolean
  href?: never
}

export default function Button({
  children,
  onImage = false,
  ...rest
}: AsLink | AsButton) {
  const disabled = 'disabled' in rest ? Boolean(rest.disabled) : false

  const className = [
    SHELL,
    onImage
      ? 'focus-visible:outline-paper dark:focus-visible:outline-ink'
      : 'focus-visible:outline-ink',
  ].join(' ')

  /**
   * `"brand"` and not `""`: the cursor ring's default teal would be invisible on
   * a button filled with jb-500, so it switches to `--color-on-brand`. Dropped
   * entirely while the button is disabled, because the attribute means "this can
   * be pressed" — see `CursorDot`.
   */
  const cursor = disabled ? undefined : 'brand'

  /**
   * NO ANIMATION WHILE SENDING, and it is structural rather than a CSS override:
   * the band is not rendered and the arrow does not carry its hover class. A
   * `group-disabled:hidden` would have been the same intent expressed as
   * something to disbelieve — `:hover` still matches a disabled button, so the
   * suppression has to be real.
   */
  const animated = !disabled

  const content = (
    <>
      {animated && <span aria-hidden="true" className={SWEEP} />}

      <span className="relative inline-flex items-center gap-2">
        {children}
        <Arrow animated={animated} />
      </span>
    </>
  )

  if ('href' in rest && rest.href !== undefined) {
    return (
      <Link href={rest.href} data-cursor={cursor} className={className}>
        {content}
      </Link>
    )
  }

  return (
    <button
      type={rest.type}
      disabled={disabled}
      data-cursor={cursor}
      className={className}
    >
      {content}
    </button>
  )
}

/**
 * Decorative: the label already says where the button goes, and an arrow that
 * announced itself would be read as a second thing. 4px of travel on hover —
 * `translate-x-1` — which is the one hover change that PERSISTS while the
 * pointer is there, the band having crossed once and gone.
 *
 * `strokeWidth` 2 rather than the 1.5 the site's other icons use: those are
 * `size-4` on body type, this is `size-3.5` beside a 13px label, and 1.5 units
 * on a 24-unit grid at 14px renders under a pixel and reads as grey.
 */
function Arrow({ animated }: { animated: boolean }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={[
        'size-3.5 shrink-0 transition-transform duration-150',
        animated ? 'motion-safe:group-hover:translate-x-1' : '',
      ].join(' ')}
    >
      <path d="M4 12h14M13 7l5 5-5 5" />
    </svg>
  )
}
