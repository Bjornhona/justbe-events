import type { MetadataRoute } from 'next'

import { routing } from '@/i18n/routing'
import { STATIC_HREFS, languageAlternates, localeUrl } from '@/lib/alternates'

/**
 * The sitemap `src/app/robots.ts` advertises.
 *
 * ── WHAT IS IN IT ─────────────────────────────────────────────────────────
 * Every page of the site in every language: each entry in
 * `routing.pathnames` — today the home page and the three legal pages —
 * crossed with `routing.locales`. Both lists are read from the routing config
 * rather than repeated here, so a route or a language added there appears in
 * the sitemap without anybody remembering this file. That is the whole reason
 * it is generated and not a static `sitemap.xml`.
 *
 * ── WHAT IS NOT, AND WHY IT NEEDS NO EXCLUSION LIST ───────────────────────
 * `/studio` and `/gate` are absent, and they are absent structurally: they sit
 * outside `[locale]` and have no entry in `routing.pathnames`, so there is no
 * list of paths to skip that somebody could forget to extend. `robots.ts`
 * disallows both as well — a sitemap is a request to crawl, so the two files
 * must not contradict each other.
 *
 * `/coming-soon` is out for the same reason. The 404 routes are out because a
 * sitemap is a list of pages that exist.
 *
 * Dynamic routes are out too, for now — see `STATIC_HREFS`. When `/work/[slug]`
 * is switched on in the routing config it will NOT appear here by itself: its
 * slugs have to be fetched from Sanity and mapped in this function, which is
 * the one change this file is expected to need.
 *
 * ── EVERY LANGUAGE IS ITS OWN ENTRY ───────────────────────────────────────
 * /es/privacidad and /en/privacy are two <url> entries, not one with the other
 * attached: Google treats a language version that is not listed in its own
 * right as one it was not told about. Each then carries the FULL alternate set
 * — both languages and x-default, itself included — which is the rule for
 * hreflang in a sitemap exactly as it is for the <link> tags. They come from
 * `languageAlternates`, the same function the <link> tags use, so the two
 * cannot drift apart.
 *
 * ── NO lastModified, changeFrequency OR priority ──────────────────────────
 * Deliberately. `lastModified: new Date()` is the obvious thing to write and
 * it is a lie: it says every page changed at build time, so after a few
 * deploys that have touched nothing it is a timestamp Google learns to ignore.
 * The honest value lives in Sanity (`legalPage.lastUpdated`, and nothing at all
 * for the home page), and fetching it would make this route dynamic for a field
 * Google treats as a hint. `changeFrequency` and `priority` are ignored
 * outright — priority is relative within one sitemap, and four pages have no
 * meaningful ranking between them.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  return STATIC_HREFS.flatMap((href) =>
    routing.locales.map((locale) => ({
      url: localeUrl(href, locale),
      alternates: { languages: languageAlternates(href) },
    })),
  )
}
