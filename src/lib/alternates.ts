import type { Metadata } from 'next'

import { getPathname, routing } from '@/i18n/routing'
import { siteUrl } from '@/lib/site'
import type { Locale } from '@/sanity/lib/locale'

/**
 * Canonical and hreflang links, and the URL building the sitemap shares with
 * them. Everything absolute the site says about its own addresses is computed
 * here, from `siteUrl` and `routing.pathnames` — so the host is configured in
 * one place and the localised paths are declared in one place.
 */

/**
 * The internal pathnames `routing.pathnames` knows — `'/'`, `'/privacy'` and
 * so on, NOT the localised segments a visitor sees. Taken from `getPathname`
 * rather than written out, so a route added to the routing config is accepted
 * here without touching this file, and a typo is a type error.
 */
export type Href = Parameters<typeof getPathname>[0]['href']

/**
 * Every STATIC page under `[locale]` — which is every page of the site bar
 * `/studio` and `/gate`. Neither of those is content, and neither is routed
 * through `routing.pathnames`; being outside that table is what keeps them out,
 * so there is no exclusion list here that somebody could forget to extend.
 *
 * Dynamic routes are filtered out, and that is not hypothetical: `/work/[slug]`
 * and `/news/[slug]` are sitting commented out in `i18n/routing.ts` waiting to
 * be switched on. A key like that cannot be resolved from the key alone —
 * `getPathname` needs the params, and given none it would put a literal
 * `/es/proyectos/[slug]` in the sitemap. So they are skipped until somebody
 * enumerates the real slugs from Sanity, which is a fetch and belongs in
 * `app/sitemap.ts`, not in a constant.
 */
export const STATIC_HREFS = Object.keys(routing.pathnames).filter(
  (href) => !href.includes('['),
) as Href[]

/**
 * The absolute URL of `href` in one locale, through the same
 * `routing.pathnames` table the navigation uses. So /privacy comes out as
 * `/es/privacidad` and `/en/privacy` without this file knowing either segment.
 */
export function localeUrl(href: Href, locale: Locale): string {
  return new URL(getPathname({ href, locale }), siteUrl).toString()
}

/**
 * The hreflang set for one page: every language it exists in, plus x-default.
 *
 * Built from `routing.locales` rather than written out, so adding a third
 * language cannot leave a two-language set behind. An incomplete set is worse
 * than none — Google ignores any page whose alternates do not list it, so one
 * missing entry drops that language, silently.
 *
 * `x-default` is Spanish: it is where a visitor whose language matches neither
 * is sent, and this is a Barcelona company whose source language is Spanish —
 * the same precedence `pickLocale` applies to the copy itself.
 *
 * The same map serves the <link> tags and the sitemap's `xhtml:link` entries,
 * because it is the same claim made in two formats. Google requires it to be
 * identical in both; sharing it is how that stops being something to remember.
 */
export function languageAlternates(href: Href): Record<string, string> {
  const languages: Record<string, string> = {}

  for (const alternate of routing.locales) {
    languages[alternate] = localeUrl(href, alternate)
  }
  languages['x-default'] = localeUrl(href, routing.defaultLocale)

  return languages
}

/**
 * `alternates` for one page, in every language it exists in.
 *
 * Each language's URL is self-canonical — /en/privacy points at itself, not at
 * the Spanish — because they are translations of one page and not duplicates of
 * it. Pointing both at /es would ask Google to drop the English from the index
 * entirely, which is the opposite of what the hreflang set is for.
 *
 * Only for pages that really do exist in both languages. A 404 must not carry
 * alternates — which is why `legalPageMetadata` returns nothing at all for a
 * policy that has not been written, rather than alternates pointing at it.
 */
export function alternates(
  href: Href,
  locale: Locale,
): NonNullable<Metadata['alternates']> {
  return {
    canonical: localeUrl(href, locale),
    languages: languageAlternates(href),
  }
}
