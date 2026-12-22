/**
 * The two themes, and the one place the vocabulary is written down.
 *
 * ── WHY THE VALUES ARE SPANISH ────────────────────────────────────────────
 * `claro` / `oscuro` is what the Studio field offers Barbara, and it is what
 * goes into `localStorage` as well. One vocabulary rather than two with a
 * mapping between them: a stored "dark" that has to be translated to an
 * `oscuro` on its way to a `dark` class is three names for one thing, and the
 * day one of the three is misspelled the theme silently falls back to the
 * default with nothing to show for it.
 *
 * The CSS class is `dark`, which is NOT a third name — it is Tailwind's
 * variant, not a theme value. `themeClass` is the only place the two meet.
 *
 * ── prefers-color-scheme IS DELIBERATELY IGNORED ──────────────────────────
 * Nothing here reads it, and the inline script below does not either. The
 * default belongs to Barbara and is set in the Studio; the visitor's own choice
 * overrides it and is remembered. An OS preference between those two would mean
 * the site opens in a theme nobody chose for it.
 */
export const THEMES = ['claro', 'oscuro'] as const

export type Theme = (typeof THEMES)[number]

/**
 * What the site falls back to when the singleton has no `defaultTheme` — which
 * is the state of every document published before the field existed. The
 * Studio's own `initialValue` says the same thing for documents created after.
 */
export const DEFAULT_THEME: Theme = 'oscuro'

/** The `localStorage` key. Namespaced, because `localStorage` is per-origin and
 *  `/studio` is served from the same one. */
export const THEME_STORAGE_KEY = 'b-events-theme'

export function isTheme(value: unknown): value is Theme {
  return value === 'claro' || value === 'oscuro'
}

/** Whatever Sanity returned, narrowed to a theme. */
export function resolveTheme(value: unknown): Theme {
  return isTheme(value) ? value : DEFAULT_THEME
}

/** The class the server renders on <html>, and the one the toggle writes. */
export function themeClass(theme: Theme): string {
  return theme === 'oscuro' ? 'dark' : ''
}

/**
 * The no-flash script, run synchronously in <head> before the browser paints
 * anything. It corrects the class the server rendered from `defaultTheme` when
 * — and only when — this visitor has chosen for themselves.
 *
 * NOT a `useEffect`, and not a `useLayoutEffect` either: both run after React
 * has hydrated, and on a slow connection the browser has painted the server's
 * HTML long before that. This runs while the parser is still reading the
 * document, so there is no frame in which the wrong theme exists.
 *
 * It writes nothing when there is no stored choice, so the server-rendered
 * class stands and the page can still be statically prerendered — `defaultTheme`
 * is read at build time, not per request.
 *
 * `try/catch` because `localStorage` throws outright, rather than returning
 * null, in a Safari private window and under a blocked-cookies policy. A
 * visitor who cannot store a preference should get Barbara's default, not an
 * unhandled exception in <head> — which would take the rest of this script, and
 * nothing else, down with it.
 *
 * Written as a string rather than a function that gets `.toString()`d: this has
 * to survive minification byte for byte, and a bundler is entitled to rename
 * anything it can see.
 */
export const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY,
)});if(t==="claro"||t==="oscuro"){document.documentElement.classList.toggle("dark",t==="oscuro")}}catch(e){}})()`

/** The stored choice, or null when there is none and when the store is not
 *  readable at all. Client only. */
export function readStoredTheme(): Theme | null {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY)
    return isTheme(stored) ? stored : null
  } catch {
    return null
  }
}

/** Remembers the choice. Silently does nothing where it cannot — the theme
 *  still changes for this page view, it just will not survive a reload. */
export function storeTheme(theme: Theme): void {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme)
  } catch {
    // See THEME_SCRIPT.
  }
}

/** Applies a theme to the live document. The counterpart of `themeClass`. */
export function applyTheme(theme: Theme): void {
  document.documentElement.classList.toggle('dark', theme === 'oscuro')
}
