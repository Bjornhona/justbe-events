'use client'

import { useCallback, useLayoutEffect, useSyncExternalStore } from 'react'
import { useTranslations } from 'next-intl'

import {
  applyTheme,
  readStoredTheme,
  storeTheme,
  type Theme,
} from '@/lib/theme'

/**
 * Client Component. The theme switch, beside ES / EN in the header.
 *
 * ── AN ICON, NOT WORDS ────────────────────────────────────────────────────
 * The header is tight in two languages — five section names and ES / EN, which
 * is what put the desktop row at `lg` rather than `md` (see `Header`) — and a
 * word here would be the seventh label on that line, pushing the switch to the
 * hamburger later than 1024 for the sake of one control that reads perfectly
 * well as a glyph. The icon is `size-4`, the cap height of the
 * `text-sm` beside it, and it sits in the same `gap-8` rhythm as everything else
 * in the row rather than being tucked against the switcher.
 *
 * WHICH ICON IS SHOWING is the action: a moon on the light theme means "press
 * for dark", a sun on the dark theme means "press for light". The STATE is
 * carried by `aria-pressed` against a label that does not move — "Tema oscuro" /
 * "Dark theme", pressed or not. That split is deliberate. Swapping the label
 * with the icon as well would announce "Cambiar a tema claro, pressed", which
 * says the state twice and contradicts itself once.
 *
 * ── BOTH ICONS ARE RENDERED; CSS PICKS ────────────────────────────────────
 * `dark:hidden` and `hidden dark:block` rather than a ternary on state, and this
 * is the no-flash rule applied to the button itself. The class on <html> is
 * already correct before the browser paints — the server renders it and the
 * inline script in <head> corrects it — so letting CSS choose means the right
 * icon is in the first frame. A ternary would paint the server's icon, wait for
 * hydration, and swap: the one visible flash this component could still have.
 *
 * ── THE STATE IS THE DOM, NOT A useState ──────────────────────────────────
 * There is exactly one source of truth for the theme and it is the class on
 * <html>, which the parser sets before React exists. A `useState` beside it
 * would be a second copy that starts out wrong on every visit by anyone who has
 * chosen a theme, and `localStorage` cannot be read during render without
 * disagreeing with the server's HTML — a hydration error, which React recovers
 * from by re-rendering, which is how the inline script's correction gets thrown
 * away and the page flashes after all.
 *
 * So the class IS the store, read through `useSyncExternalStore` with a
 * MutationObserver as the subscription. `getServerSnapshot` returns Barbara's
 * default, which is what the server rendered, so hydration matches; React then
 * reads the real DOM and corrects `aria-pressed` on its own.
 */
export function ThemeToggle({ defaultTheme }: { defaultTheme: Theme }) {
  const t = useTranslations('Nav')

  const isDark = useSyncExternalStore(
    subscribeToThemeClass,
    getThemeClass,
    useCallback(() => defaultTheme === 'oscuro', [defaultTheme]),
  )

  // Re-applies the stored choice to <html>. A DOM write and nothing else — the
  // `aria-pressed` above hears about it through the observer rather than being
  // set from in here.
  //
  // In production this is a no-op: the inline script has already done it. It
  // exists for development, where React's Strict Mode remounts once and on that
  // remount resets <html> to only the attributes it manages from JSX — throwing
  // away what the script wrote and rendering the page in the wrong theme. A
  // layout effect, so the repair lands before paint.
  useLayoutEffect(() => {
    applyTheme(readStoredTheme() ?? defaultTheme)
  }, [defaultTheme])

  function toggle() {
    const next: Theme = isDark ? 'claro' : 'oscuro'
    applyTheme(next)
    storeTheme(next)
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={t('theme')}
      aria-pressed={isDark}
      data-cursor=""
      // `text-sm` is inherited; the padding is what gets the hit area past 24px
      // without the icon growing larger than the type beside it. The colour is
      // `currentColor`, so the header's own ink/paper inversion over the hero
      // image carries the icon with it.
      className="flex items-center justify-center rounded-xs p-1 transition-opacity hover:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current"
    >
      {/* Decorative: the button's accessible name is the aria-label, and an
          icon that announced itself as well would be read twice. */}
      <MoonIcon className="size-4 dark:hidden" />
      <SunIcon className="hidden size-4 dark:block" />
    </button>
  )
}

/** The class on <html> as an external store. */
function subscribeToThemeClass(onStoreChange: () => void) {
  const observer = new MutationObserver(onStoreChange)
  observer.observe(document.documentElement, { attributeFilter: ['class'] })
  return () => observer.disconnect()
}

function getThemeClass() {
  return document.documentElement.classList.contains('dark')
}

/**
 * Both icons are 24-unit squares drawn in stroke at 1.5 units — the weight that
 * reads as Satoshi Medium's stems at this size rather than heavier than the type
 * it sits beside. `currentColor` throughout.
 */
function MoonIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z" />
    </svg>
  )
}

function SunIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <circle cx="12" cy="12" r="4.25" />
      {/* The eight rays as one path: four orthogonal and four diagonal, each
          running from 7.4 to 9.6 units out of centre so the gap to the disc is
          the same all the way round. */}
      <path d="M12 2.4v2.2M12 19.4v2.2M2.4 12h2.2M19.4 12h2.2M5.2 5.2l1.6 1.6M17.2 17.2l1.6 1.6M18.8 5.2l-1.6 1.6M6.8 17.2l-1.6 1.6" />
    </svg>
  )
}
