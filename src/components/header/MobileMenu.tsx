'use client'

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { useTranslations } from 'next-intl'

import { CONTAINER } from '@/lib/container'

import { MENU_LABEL_CLASS } from './sections'

/**
 * The word "Menú" + a full-screen overlay.
 *
 * The links inside are Server Components passed as `children`, so the labels
 * and the locale switcher are rendered on the server and this file only ships
 * the open/close behaviour. `brand` is the same arrangement for the wordmark —
 * see below.
 *
 * Closing on link click is done by delegation on the overlay rather than by
 * cloning the children and attaching handlers — that is what lets the children
 * stay server-rendered. It is also why the links' entrance animation is CSS
 * rather than Motion: see `@keyframes menu-rise` in globals.css.
 *
 * ── WORDS, NOT ICONS ──────────────────────────────────────────────────────
 * The hamburger and the X are gone, replaced by "Menú" and "Cerrar" set in the
 * desktop menu's own small spaced capitals. Two consequences worth stating:
 *
 * Neither button carries an `aria-label` any more, and that is the point. A
 * button with visible text takes its accessible name from that text; adding a
 * label would override it and announce something the visitor cannot see. The
 * two catalogue strings that used to be those labels are now the visible words
 * — `Nav.menu` and `Nav.close` — rather than a second pair beside them.
 *
 * `min-h-11 min-w-11` is the 44px target the brief asks for, kept independent
 * of how wide the word happens to be: "Menú" at 12px tracked is about 45px and
 * "Close" is narrower, so neither can be relied on to reach the minimum on its
 * own. The negative margin pulls the box's edge out past the padding so the
 * WORD still lines up with the container, while the target overhangs it.
 */
export function MobileMenu({
  brand,
  children,
}: {
  /**
   * The wordmark, as `Header` already renders it for the top bar — link,
   * aria-label and all. It is passed in rather than imported because `Logo` and
   * the localised `Link` belong to the server, and because the overlay must not
   * own a second copy of the markup that would then be free to drift from the
   * header's.
   *
   * It renders a SECOND time inside the overlay, on purpose. The overlay is
   * opaque and covers the header, so the visible wordmark has to be this one;
   * `aria-modal` means assistive tech ignores the one underneath, so there is
   * no duplicate announced.
   */
  brand: ReactNode
  children: ReactNode
}) {
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const overlayRef = useRef<HTMLDivElement>(null)

  const close = useCallback(() => setOpen(false), [])

  // Move focus into the overlay when it opens and back to the trigger when it
  // closes, so a keyboard user is never left focused on a hidden element.
  //
  // ── `opened` IS WHAT STOPS THIS FIRING ON MOUNT ───────────────────────────
  // Without it the `else` branch runs on the very first render — `open` is
  // false and nothing has been focused yet, so `document.activeElement` IS the
  // body — and the trigger takes focus on every page load. That was already
  // true before this component was restyled and was easy to miss when the
  // trigger was three hairlines: the focus ring was a thin box around a 24px
  // icon. Around the word "Menú" it is a 2px rectangle sitting in the header of
  // every mobile page load, which is how it was found.
  //
  // The ref rather than state: nothing renders off it, and flipping it must not
  // itself cause a render.
  const opened = useRef(false)
  useEffect(() => {
    if (open) {
      opened.current = true
      closeRef.current?.focus()
    } else if (opened.current && document.activeElement === document.body) {
      triggerRef.current?.focus()
    }
  }, [open])

  useEffect(() => {
    if (!open) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setOpen(false)
        triggerRef.current?.focus()
        return
      }

      if (event.key !== 'Tab') return

      // Keep Tab inside the overlay. Without this, tabbing past the last link
      // walks into the page behind, which is still there and still focusable.
      // The wordmark's link is inside the overlay now, so it is caught by this
      // query and is simply the first stop in the cycle.
      const focusable = overlayRef.current?.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled])',
      )
      if (!focusable || focusable.length === 0) return

      const first = focusable[0]
      const last = focusable[focusable.length - 1]

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    // Stop the page behind the overlay from scrolling. On <body> rather than
    // <html>: the root's own `overflow` is `visible`, so the UA propagates the
    // body's to the viewport instead — and leaving the root alone is what keeps
    // the scrollbar's width in the layout, so the page behind does not shift
    // sideways as the overlay opens.
    //
    // This covers the gesture; `data-lenis-prevent` on the overlay covers Lenis.
    // See the attribute below — the two are a pair, and neither is sufficient.
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', onKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  const t = useTranslations('Nav')

  return (
    // `lg`, not `md`: the paired half of the desktop row's `hidden lg:flex`.
    // See `Header`, which carries the measurement that chose it.
    <div className="lg:hidden">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-expanded={open}
        aria-controls="mobile-menu"
        data-cursor=""
        className={`-mr-2 flex min-h-11 min-w-11 items-center justify-end px-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current ${MENU_LABEL_CLASS}`}
      >
        {t('menu')}
      </button>

      {open && (
        <div
          ref={overlayRef}
          id="mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-label={t('mobile')}
          // LENIS DOES NOT SEE `overflow: hidden`. It reads wheel events itself
          // and writes the scroll position programmatically, and a programmatic
          // scroll is allowed on an `overflow: hidden` viewport — so without
          // this the page behind the open overlay still moves under a trackpad
          // or a mouse. (A touch swipe does not: `syncTouch` is off, so touch
          // scrolling is the browser's and the overflow lock catches it. The
          // overlay has to hold both.)
          //
          // The attribute is Lenis's own opt-out: a gesture whose event path
          // contains it is handed back to the browser untouched, where the lock
          // above is waiting for it. Preferred over `lenis.stop()` because it
          // needs no reference to the instance — `SmoothScroll` owns that, and
          // it is mounted in the layout, several levels away from here.
          //
          // It is ALSO what makes the overlay's own scrolling work on a short
          // screen: `overflow-y-auto` below would otherwise be a surface Lenis
          // is busy hijacking.
          data-lenis-prevent
          // Any click that lands on a link bubbles to here and closes the
          // overlay — the five section links, the locale switcher, and the
          // wordmark, which goes to the top of the page.
          onClick={(event) => {
            if ((event.target as HTMLElement).closest('a')) close()
          }}
          // `fixed inset-0` is measured against the viewport, not the page, so
          // the overlay covers the whole screen at any scroll position — the
          // header included, which is why the wordmark is re-rendered inside.
          // That holds only because `HeaderShell` keeps its `backdrop-filter`
          // on a sibling rather than on the <header>: a backdrop filter makes
          // an element the containing block for its fixed descendants, and this
          // would then be trapped in a 4.5rem strip. See the long note there.
          //
          // `bg-paper` is opaque — the page behind must not read through it.
          // The overlay overrides the header's text colour too, which is
          // `text-paper` while the header is transparent over the hero.
          //
          // ── THE SCROLL IS THE OVERLAY'S, NOT THE PAGE'S ─────────────────
          // `overflow-y-auto` with `overscroll-contain`: on a short screen (or
          // a landscape phone) five 40px links plus the switcher row can be
          // taller than the viewport, and the menu scrolls itself. `contain`
          // stops the gesture chaining to the locked page behind once the
          // overlay reaches its end.
          className="fixed inset-0 z-50 flex flex-col overflow-y-auto overscroll-contain bg-paper text-ink"
        >
          {/* The top bar, laid out to the same grid as the real header: same
              height, same max width, same padding. That is what puts this
              wordmark exactly where the one underneath it was, so opening the
              menu does not nudge the logo. */}
          <div
            className={`${CONTAINER} flex h-18 shrink-0 items-center justify-between gap-6`}
          >
            {brand}

            <button
              ref={closeRef}
              type="button"
              onClick={close}
              data-cursor=""
              className={`-mr-2 flex min-h-11 min-w-11 items-center justify-end px-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-jb-700 ${MENU_LABEL_CLASS}`}
            >
              {t('close')}
            </button>
          </div>

          {/* The list starts a little under the header rather than centring in
              what is left: `pt-10` is the "little below" the brief asks for,
              and the stack is top-aligned so the first link sits in a fixed
              place regardless of how many there are. Centring moved it every
              time `Process` or `Work` dropped out.

              Same `CONTAINER` as the bar above, so the links'
              left edge is the wordmark's left edge. `pb-16` keeps the last row
              off the bottom of the screen on a phone with a home indicator. */}
          <div className={`${CONTAINER} pt-10 pb-16`}>
            {children}
          </div>
        </div>
      )}
    </div>
  )
}
