import type { Metadata } from 'next'

import { getPathname, routing } from '@/i18n/routing'
import type { Locale } from '@/sanity/lib/locale'

/**
 * The canonical and hreflang links for a page that exists in both languages.
 *
 * ── WHY THE ORIGIN IS WRITTEN HERE AND NOT READ FROM THE ENVIRONMENT ──────
 * `metadataBase` comes from NEXT_PUBLIC_SITE_URL, and that variable answers a
 * different question: "what host is THIS deploy served from". A canonical URL
 * answers "what host should this page be indexed under", and there is exactly
 * one correct answer to that for the whole life of the site. Resolving it from
 * the environment would make every preview deploy declare itself canonical —
 * each one claiming to be the real /es and /en, and all of them pointing
 * hreflang at a URL that will be gone next week.
 *
 * NOTE: this is `www.b-events.es` while NEXT_PUBLIC_SITE_URL is
 * `b-events.es` without the www. If both hosts serve the site, this file is
 * the one that decides which Google keeps — so if the bare domain is the one
 * that should win, this constant is what changes, not the env var.
 */
export const SITE_ORIGIN = 'https://www.b-events.es'

/**
 * The internal pathnames `routing.pathnames` knows — `'/'`, `'/privacy'` and
 * so on, NOT the localised segments a visitor sees. Taken from `getPathname`
 * rather than written out, so a route added to the routing config is accepted
 * here without touching this file, and a typo is a type error.
 */
type Href = Parameters<typeof getPathname>[0]['href']

/**
 * Builds the absolute URL of `href` in one locale, through the same
 * `routing.pathnames` table the navigation uses. So /privacy comes out as
 * `/es/privacidad` and `/en/privacy` without this file knowing either segment:
 * the localised paths are declared once, in `i18n/routing.ts`.
 */
function localeUrl(href: Href, locale: Locale): string {
  return new URL(getPathname({ href, locale }), SITE_ORIGIN).toString()
}

/**
 * `alternates` for one page, in every language it exists in.
 *
 * Each language's URL is self-canonical — /en/privacy points at itself, not at
 * the Spanish — because they are translations of one page and not duplicates of
 * it. Pointing both at /es would ask Google to drop the English from the index
 * entirely, which is the opposite of what the hreflang set is for.
 *
 * `x-default` is Spanish: it is where a visitor whose language matches neither
 * is sent, and this is a Barcelona company whose source language is Spanish —
 * the same precedence `pickLocale` applies to the copy itself.
 *
 * Only for pages that really do exist in both languages. A 404 must not carry
 * alternates — which is why `legalPageMetadata` returns nothing at all for a
 * policy that has not been written, rather than alternates pointing at it.
 */
export function alternates(
  href: Href,
  locale: Locale,
): NonNullable<Metadata['alternates']> {
  const languages: Record<string, string> = {}

  // Built from `routing.locales` rather than written out, so adding a third
  // language cannot leave a two-language hreflang set behind. An incomplete
  // set is worse than none: Google ignores any page whose alternates do not
  // list it, so one missing entry drops that language, silently.
  for (const alternate of routing.locales) {
    languages[alternate] = localeUrl(href, alternate)
  }
  languages['x-default'] = localeUrl(href, routing.defaultLocale)

  return {
    canonical: localeUrl(href, locale),
    languages,
  }
}
