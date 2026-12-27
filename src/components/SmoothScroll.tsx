'use client'

import Lenis from 'lenis'
import { useEffect } from 'react'

/**
 * Inertial scrolling, for the feel of the scroll itself and nothing else.
 *
 * Renders nothing. It is mounted once, in `[locale]/layout.tsx`, and the whole
 * of it is one effect — Lenis is a side effect on the document, not a piece of
 * UI, so there is no element here to style or to get in anything's way.
 *
 * ── WHAT IT DELIBERATELY IS NOT ───────────────────────────────────────────
 * Default options, and no scroll wrapper: Lenis scrolls the window, so the page
 * keeps one scroller, the native scrollbar, and every `position: sticky` and
 * `IntersectionObserver` that depends on the document being the thing that
 * scrolls — which on this page is `Reveal`'s `whileInView` in every section,
 * and `useScroll` in `ProcessThread`, `HeroPhoto` and `HeroText`. A wrapper
 * element is how all of that quietly stops working, and the three `useScroll`
 * callers are also why `window.scrollY` has to stay the real scroll position:
 * `HeroText` measures against it directly.
 *
 * ── WHY IT IS MOUNTED HERE AND NOT IN `app/layout.tsx` ─────────────────────
 * `app/layout.tsx` is above `/studio`, and Sanity Studio is an application with
 * its own scroll containers — smoothing the window underneath it is both
 * pointless and a thing to debug later. `[locale]/layout.tsx` is the document
 * shell for the site itself, so the effect reaches exactly the pages that want
 * it.
 *
 * ── THE VENDOR STYLESHEET IS NOT IMPORTED, ON PURPOSE ──────────────────────
 * `lenis/dist/lenis.css` sets `height: auto` on `html.lenis` and its body. This
 * document is `h-full` on <html> and `min-h-full flex flex-col` on <body> —
 * the sticky footer — and a percentage min-height resolves against an auto
 * parent as auto, so importing it would drop the footer up the page on every
 * short route (the legal pages, 404). Nothing else in that file applies: the
 * remaining rules cover `stop()`, `data-lenis-prevent` and iframes, none of
 * which this site uses. `documentElement.scrollHeight` reports the full
 * document whatever `height` says, so Lenis measures the page correctly without
 * it.
 *
 * `scroll-behavior: smooth` in `globals.css` is left alone for the same reason
 * it is harmless: Lenis writes every scroll position with `behavior: 'instant'`,
 * which the CSS cannot override. It still covers the one case Lenis does not —
 * arriving at a hash from another route, where Next does the scrolling.
 */
export default function SmoothScroll() {
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')

    let lenis: Lenis | null = null

    /**
     * The anchor nav, handed to Lenis.
     *
     * Servicios, Proyectos and Contacto are `{pathname: '/', hash}` links
     * through next-intl, which is to say `next/link`, which is to say that
     * without this they scroll the window themselves and Lenis is left behind:
     * the page jumps (or natively smooth-scrolls) while the inertia it is
     * holding goes nowhere.
     *
     * CAPTURE PHASE, and that is the whole trick. React's own listeners are
     * delegated to the root and run in the bubble phase, and `next/link`'s
     * handler begins `if (e.defaultPrevented) return`. Preventing here, on the
     * way down, is what makes the interception total rather than a second
     * scroller racing the first.
     *
     * `scrollTo` reads the target's own `scroll-margin-top` and applies it, so
     * the fixed header's clearance comes from the `section[id]` rule in
     * `globals.css` — the same rule the native behaviour used. The header's
     * height is NOT re-stated here as a pixel offset: `--header-h` stays the
     * one place it is written down.
     */
    const onClickCapture = (event: MouseEvent) => {
      if (!lenis || event.defaultPrevented) return

      // Everything that is not a plain left-click belongs to the browser:
      // cmd- and middle-clicks open tabs, shift opens windows.
      if (
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return
      }

      const node = event.target
      if (!(node instanceof Element)) return

      const anchor = node.closest('a[href]')
      if (!(anchor instanceof HTMLAnchorElement)) return
      if (anchor.hasAttribute('download')) return
      if (anchor.target && anchor.target !== '_self') return

      // `anchor.href` is resolved and absolute whatever the attribute said.
      // Same page only: a hash on another route is a real navigation, and Next
      // has to run it and scroll when it lands.
      const url = new URL(anchor.href)
      if (url.origin !== location.origin) return
      if (url.pathname !== location.pathname) return
      if (!url.hash) return

      const target = document.getElementById(
        decodeURIComponent(url.hash.slice(1)),
      )
      if (!target) return

      event.preventDefault()
      lenis.scrollTo(target)

      // The URL still has to gain the fragment — the point of intercepting is
      // that the scroll feels different, not that the link stops behaving like
      // a link. Next patches `pushState` to keep its own canonical URL in step,
      // so `usePathname` (which `HeaderShell` reads) does not go stale, and it
      // does no scrolling of its own on the way through.
      history.pushState(null, '', url.hash)
    }

    /**
     * Reduce Motion means NO LENIS AT ALL — not a shorter duration. Inertia is
     * the effect, so a faster version of it is still the effect.
     *
     * Subscribed rather than read once, which is the one thing `useReducedMotion`
     * cannot do and the reason this does not use it: flipping the OS setting
     * with the tab open tears Lenis down and gives the page its native scroll
     * back, and flipping it off builds it again. Everywhere else on the site
     * that gap is covered by a CSS rule in `globals.css`; a scroll
     * implementation has no CSS to fall back to, so it has to listen.
     */
    const sync = () => {
      if (query.matches) {
        if (!lenis) return
        document.removeEventListener('click', onClickCapture, true)
        lenis.destroy()
        lenis = null
        return
      }

      if (lenis) return
      lenis = new Lenis({ autoRaf: true })
      document.addEventListener('click', onClickCapture, true)
    }

    sync()
    query.addEventListener('change', sync)

    return () => {
      query.removeEventListener('change', sync)
      document.removeEventListener('click', onClickCapture, true)
      lenis?.destroy()
      lenis = null
    }
  }, [])

  return null
}
