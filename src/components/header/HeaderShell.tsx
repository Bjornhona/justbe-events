'use client'

import { useEffect, useState, type ReactNode } from 'react'

import { usePathname } from '@/i18n/routing'
import { CONTAINER } from '@/lib/container'

/**
 * The only reason any of the header is a Client Component: it needs to know
 * whether the page has been scrolled past the hero.
 *
 * Everything inside arrives as `children` — already rendered on the server — so
 * the nav labels, the wordmark and the translations stay out of the client
 * bundle. This component ships the scroll listener and nothing else.
 *
 * `position: fixed` rather than `sticky`: "transparent over the hero" only
 * works if the header is out of flow and the hero starts at y=0. A sticky
 * header occupies its own strip at the top and can never overlay anything.
 * Pages without a hero therefore need `pt-18` on their first element.
 */
export function HeaderShell({
  children,
  overImage = false,
}: {
  children: ReactNode
  /**
   * True when the home page's hero is the full-bleed `overlay` — a photograph
   * running underneath this header. Computed on the server from `heroState`
   * and passed down, because this component cannot read Sanity and must not
   * re-derive the rule. See `lib/hero.ts`.
   */
  overImage?: boolean
}) {
  const [scrolled, setScrolled] = useState(false)

  // The transparent state exists for exactly one thing: sitting over the hero
  // image at the top of the home page. Every other route starts with text on
  // paper, where a transparent header has no bottom border and reads as if it
  // is floating loose over the content — and on the legal pages it would sit
  // directly on top of the first heading.
  //
  // Keyed off "is this the home page" rather than a list of legal routes, so a
  // page added later is solid by default and only the one page with a hero
  // opts out. `usePathname` here is the one from `@/i18n/routing`: it returns
  // the *internal* path, so this is '/' for both /es and /en without having to
  // strip the locale.
  const pathname = usePathname()
  const overHero = pathname === '/'

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 80)

    // Run once on mount: the browser restores the previous scroll position on
    // reload and back-navigation, so we can hydrate already past the threshold
    // and never receive a scroll event to tell us.
    onScroll()

    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const solid = scrolled || !overHero

  return (
    <header
      className={[
        'fixed inset-x-0 top-0 z-50 h-18',
        'transition-colors duration-300 ease-out motion-reduce:transition-none',
        solid
          ? 'text-ink border-b border-line'
          : // Transparent, over the hero. The ink/paper choice is the hero's
            // state, not a preference: over `bare` and `bands` this strip is
            // paper, so the wordmark stays `text-ink`; over `overlay` it is a
            // photograph, where ink disappears into any dark frame.
            //
            // `text-paper` is only safe there because the hero paints a top
            // gradient — `hero-scrim` at 45% falling to nothing by 180px —
            // precisely so this strip has a known ground. The two are a pair:
            // changing one without the other breaks the wordmark. `Hero`
            // carries the contrast arithmetic for those two numbers, including
            // the 36px the nav labels are read at, and the `scrolled > 80`
            // threshold below is part of it.
            //
            // The `dark:text-ink` is the other half of that pair. That gradient
            // is a scrim over a photograph and deliberately does NOT invert with
            // the theme, so the wordmark on it cannot either: the light colour
            // over a ground that holds still is `paper` on the light theme and
            // `ink` on the dark one. `Hero` carries the full explanation.
            overImage
            ? 'text-paper border-b border-transparent dark:text-ink'
            : 'text-ink border-b border-transparent',
      ].join(' ')}
    >
      {/* THE GROUND, AND THE REASON IT IS NOT ON THE <header> ITSELF.
       *
       * `backdrop-filter` makes an element the containing block for its
       * `position: fixed` descendants — the same clause that `transform` and
       * `filter` fall under. With the blur on the header, the mobile menu's
       * `fixed inset-0` overlay resolved against this 4.5rem strip instead of
       * the viewport: the links rendered over the page (it overflows) with a
       * paper ground only as tall as the header. It worked at the top of the
       * home page for one reason — that is the single state where no blur is
       * applied — and was broken on every scrolled page and on every route
       * without a hero, where the solid state is the resting state.
       *
       * So the painted layer is a child and the header carries no
       * containing-block property. Only the background and the blur moved; the
       * border stays above, because a border is not one of those properties and
       * belongs with the text colour it fades in alongside.
       *
       * `aria-hidden` and `absolute inset-0`: it is a surface, with nothing in
       * it to read and no box of its own to contribute. The content below is
       * `relative` so it paints over this rather than under it — the blur makes
       * this a stacking context, so DOM order alone would not be enough.
       *
       * `header-glass` rather than `bg-paper/95 backdrop-blur-sm`: 75% paper
       * and a 12px blur, with a solid fallback where `backdrop-filter` is
       * unsupported and where the visitor has asked for reduced transparency.
       * It is one class in globals.css because those two fallbacks are
       * conditional rules that have to beat the first one on source order —
       * that file carries the reasoning and the contrast figures. It is applied
       * ONLY in the solid branch, so it never has to out-specify
       * `bg-transparent`, which is a layered utility it would silently win
       * against. */}
      <div
        aria-hidden="true"
        className={[
          'absolute inset-0',
          'transition-colors duration-300 ease-out motion-reduce:transition-none',
          solid ? 'header-glass' : 'bg-transparent',
        ].join(' ')}
      />

      <div
        className={`${CONTAINER} relative flex h-full items-center justify-between gap-6`}
      >
        {children}
      </div>
    </header>
  )
}
