/**
 * The site's public address, in one place.
 *
 * Four things need it and they must agree: `metadataBase` in the [locale]
 * layout, the canonical and hreflang links in `lib/alternates.ts`, every URL in
 * `app/sitemap.ts`, and the `host` and `sitemap` lines in `app/robots.ts`. A
 * canonical on one host while robots.txt advertises another is how a site asks
 * Google two different questions and gets neither answered.
 *
 * It includes the `www`, because `b-events.es` redirects to
 * `www.b-events.es` — so the www host is the one that serves pages and the one
 * every absolute URL the site emits must name. Changing which host is canonical
 * is a change to NEXT_PUBLIC_SITE_URL and nothing else.
 *
 * Asserted rather than defaulted, following `sanity/env.ts`: a missing value
 * should stop the build with this sentence, not quietly ship a sitemap and a
 * set of canonicals pointing at `undefined`.
 */
export const siteUrl = assertValue(
  process.env.NEXT_PUBLIC_SITE_URL,
  'Missing environment variable: NEXT_PUBLIC_SITE_URL',
)

function assertValue<T>(v: T | undefined, errorMessage: string): T {
  if (v === undefined) {
    throw new Error(errorMessage)
  }

  return v
}
