import { getLocale, getTranslations } from 'next-intl/server'

import { Link } from '@/i18n/routing'
import HeroText from '@/components/sections/HeroText'
import { pickLocaleOrNull, type Locale } from '@/sanity/lib/locale'
import { getSiteSettings } from '@/sanity/lib/queries'

/**
 * Server Component. No image: the claim is the hero, so the only things
 * competing for attention are the type and the single accent word.
 *
 * ── WHERE THE HEADLINE COMES FROM ─────────────────────────────────────────
 * `siteSettings.tagline` — the "Claim" field in the Studio — when it has
 * text, and the `Hero.tagline` catalogue string when it does not. The
 * catalogue is the fallback, not the source: editing the claim in the Studio
 * is what changes the headline.
 *
 * The one thing the CMS cannot carry is the accent. The fallback marks one
 * word with an `<accent>` tag — "just" in English, "solo" in Spanish, both
 * mid-sentence, which is why it is a tag and not a split string: translators
 * move it and nothing here needs to know where it landed. A claim written in
 * the Studio is a plain string, so it renders in one colour. If the accent
 * turns out to matter on Barbara's own copy, the place to add it is here —
 * parse a marker out of the string before handing it to `HeroText`, which
 * already accepts rich text and already rebuilds lines around an inline span.
 *
 * The line-by-line reveal in `HeroText` takes the headline apart and puts it
 * back together around that span wherever it ended up.
 *
 * This file keeps the copy, the CTA's destination and the section box. The four
 * text blocks and their classes live in `HeroText`, which has to own them: it
 * animates each one, and the lead and the CTA cannot be timed until the browser
 * has told it how many lines the headline rags to.
 *
 * `min-h-svh` rather than `min-h-screen`: on mobile Safari `100vh` includes the
 * retracting URL bar, which pushes the scroll cue below the fold on load.
 */
export default async function Hero() {
  const [t, requestedLocale, settings] = await Promise.all([
    getTranslations('Hero'),
    getLocale(),
    getSiteSettings(),
  ])

  // Narrowed rather than cast, as in `Pillars`: `getLocale()` is typed as a
  // bare string, and anything unexpected falls back to Spanish — the same rule
  // `pickLocale` applies to the fields themselves.
  const locale: Locale = requestedLocale === 'en' ? 'en' : 'es'

  const claim = pickLocaleOrNull(settings?.tagline, locale)
  const lead = pickLocaleOrNull(settings?.heroLead, locale)

  return (
    <section className="bg-paper relative flex min-h-svh flex-col justify-center">
      {/* A full-height hero takes its space from the viewport, not from a
          padding multiplier: `min-h-svh` above is the measurement, and this
          padding only has to keep the type off the header and off the bottom
          edge on a short screen.

          15vh, not the 18vh of the standard `Section.tsx` rhythm. The hero is
          the one section that has to fit five things on one screen, and the
          eyebrow added 52px to a stack that already filled a 1440x800 laptop:
          at 18vh the CTA fell 8px below the fold and the scroll cue 12px. The
          3vh difference is 24px at that height — just enough, and it only
          comes off the top, so the bottom of the hero is unchanged. */}
      <div className="mx-auto w-full max-w-6xl px-4 py-[clamp(7rem,15vh,14rem)] sm:px-6">
        <HeroText
          eyebrow={t('eyebrow')}
          tagline={
            claim ??
            t.rich('tagline', {
              accent: (chunks) => <span className="text-jb-500">{chunks}</span>,
            })
          }
          lead={lead ?? t('lead')}
          cta={
            <Link
              href={{ pathname: '/', hash: 'section-contact' }}
              className="text-jb-700 group relative inline-block rounded-xs focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current"
            >
              {t('cta')}
              {/* Wipes in from the left and out to the right, so the underline
                  reads as one continuous stroke rather than a fade. */}
              <span
                aria-hidden="true"
                className="absolute -bottom-1 left-0 h-px w-full origin-right scale-x-0 bg-current transition-transform duration-300 ease-out group-hover:origin-left group-hover:scale-x-100 group-focus-visible:origin-left group-focus-visible:scale-x-100 motion-reduce:transition-none"
              />
            </Link>
          }
        />
      </div>

      {/* Decorative, so it is not announced and carries no string to translate.
          Hidden outright under reduced motion — a static line at the foot of
          the hero would read as a stray rule rather than an invitation. */}
      <span
        aria-hidden="true"
        className="bg-ink-muted/40 pointer-events-none absolute inset-x-0 bottom-10 mx-auto h-10 w-px animate-bounce motion-reduce:hidden"
      />
    </section>
  )
}
