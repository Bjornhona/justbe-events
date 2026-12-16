import { getLocale, getTranslations } from 'next-intl/server'
import type { ReactNode } from 'react'

import { Link } from '@/i18n/routing'
import HeroMedia from '@/components/sections/HeroMedia'
import HeroText from '@/components/sections/HeroText'
import { imageSource, urlFor } from '@/sanity/lib/image'
import { pickLocaleOrNull, type Locale } from '@/sanity/lib/locale'
import { getSiteSettings } from '@/sanity/lib/queries'

/**
 * Server Component. The hero, in three states: with a video, with a still
 * image, or with neither.
 *
 * ── TWO BANDS, NEVER A BACKDROP ───────────────────────────────────────────
 * The media is stacked above the type, not behind it. Text on footage is a
 * contrast problem that cannot be solved once and for all — it depends on the
 * frame, and the frame changes — and solving it with a scrim means dimming the
 * footage Barbara paid for. So the two bands are siblings: the media keeps its
 * own 70svh, the type keeps the paper ground it was designed on, and neither
 * has to compromise for the other.
 *
 * With no media the text band is the whole hero and the section is exactly what
 * it was before any of this: one screen, `min-h-svh`, the stack centred in it.
 * That state also gets the dot — see `DOT_CLASS` in `HeroText`.
 *
 * ── WHERE THE HEADLINE COMES FROM ─────────────────────────────────────────
 * `siteSettings.tagline` — the "Claim" field in the Studio — when it has text,
 * and the `Hero.tagline` catalogue string when it does not. The catalogue is
 * the fallback, not the source: editing the claim in the Studio is what changes
 * the headline.
 *
 * Both paths can carry the accent, by different means. The catalogue string
 * marks its word with an `<accent>` tag and `t.rich` turns it into the span;
 * a Studio string wraps the word in asterisks and `withAccent` below turns it
 * into the same span. One word, one colour, two spellings — because a `string`
 * field in Sanity cannot hold markup, and the Studio is not the place to teach
 * anyone a tag.
 *
 * Which word it is matters, which is why neither spelling is a split on a word
 * index: it is "just" in English and "solo" in Spanish, mid-sentence in both.
 * The marker travels with the sentence, and nothing here needs to know where it
 * landed. The line-by-line reveal in `HeroText` takes the headline apart and
 * puts it back together around that span wherever it ended up.
 *
 * This file keeps the copy, the CTA's destination and the section box. The four
 * text blocks and their classes live in `HeroText`, which has to own them: it
 * animates each one, and the lead and the CTA cannot be timed until the browser
 * has told it how many lines the headline rags to.
 *
 * `min-h-svh` rather than `min-h-screen`: on mobile Safari `100vh` includes the
 * retracting URL bar, which pushes the scroll cue below the fold on load.
 */

/**
 * One asterisk-wrapped word, as the accent span.
 *
 * `*imposible*` → the same `text-jb-500` span the `<accent>` tag produces in
 * the catalogue, so the two sources render identically and there is only one
 * accent colour in the codebase.
 *
 * Deliberately not Markdown and deliberately not a parser. `split` on a
 * capturing group hands back alternating plain and marked runs — even indices
 * outside the asterisks, odd indices inside them — which is the entire grammar:
 * no nesting, no escaping, no other syntax. A string with no asterisks comes
 * back as a single run and is returned as the plain string it was, so the
 * common case does not allocate an array of spans or change a single byte of
 * what `HeroText` receives. An unclosed asterisk matches nothing and renders as
 * itself, which is the honest failure: a stray `*` on the page is a typo
 * somebody can see and fix, where silently eating it is not.
 *
 * `[^*]+` keeps a marked run free of asterisks, so the match cannot span from
 * one word's opening marker to the next word's. It can still hold a space —
 * `*dos palabras*` is two accented words — and the splitter handles that
 * exactly as it handles the two words of a translated `<accent>` tag.
 *
 * ── THE SPLITTER KEEPS THE MARKED WORD WHOLE ──────────────────────────────
 * This is not an accident, and it is worth knowing where it is enforced. The
 * accent is its own `Segment`, so `toWords` in `lib/lines.ts` emits it as one
 * word and the probe lays it out in one box. A word only breaks if the browser
 * breaks inside it, and `measureLines` refuses to return a measurement where
 * any word produced two client rects — the heading fades in whole instead of
 * rebuilding a line that would be clipped. The punctuation case is covered by
 * the same machinery: `aunque parezca *imposible*,` leaves the comma as a
 * separate run with no whitespace before it, and two adjacent inline boxes with
 * nothing between them give the browser no break opportunity at all.
 */
function withAccent(claim: string): ReactNode {
  const runs = claim.split(/\*([^*]+)\*/)
  if (runs.length === 1) return claim

  return runs.map((run, index) =>
    index % 2 === 1 ? (
      <span key={index} className="text-jb-500">
        {run}
      </span>
    ) : (
      run
    ),
  )
}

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

  // `fit('max')` rather than a crop: the band is `object-cover`, so the framing
  // is CSS's job and the hotspot's, and cropping server-side as well would mean
  // cropping twice. 2400 covers a 2x wide desktop; Next picks down from it.
  const image = imageSource(settings?.heroImage)
  const imageSrc = image
    ? urlFor(image).width(2400).fit('max').auto('format').url()
    : null
  const videoSrc = settings?.heroVideoUrl ?? null
  const hasMedia = Boolean(videoSrc || imageSrc)

  return (
    <section
      className={
        hasMedia
          ? // The media band brings its own height and the text band its own
            // padding, so there is nothing left for `min-h-svh` to do: the two
            // together are already taller than the viewport, and forcing a
            // minimum on top of that would only centre the pair against empty
            // space on a very tall screen.
            //
            // The padding is the header. It is `position: fixed` and
            // transparent over the home page's hero (see `HeaderShell`), which
            // is right over paper and wrong over a photograph: the wordmark is
            // `text-ink` and disappears into a dark frame, and inverting it
            // would only move the problem to a bright one. So the band starts
            // below the header rather than under it — the same rule as the
            // type, for the same reason. Nothing sits on the media.
            'bg-paper relative pt-[var(--header-h)]'
          : 'bg-paper relative flex min-h-svh flex-col justify-center'
      }
    >
      {hasMedia && <HeroMedia videoSrc={videoSrc} imageSrc={imageSrc} />}

      {/* A full-height hero takes its space from the viewport, not from a
          padding multiplier: `min-h-svh` above is the measurement, and this
          padding only has to keep the type off the header and off the bottom
          edge on a short screen.

          15vh, not the 18vh of the standard `Section.tsx` rhythm. That was
          measured against a stack with an eyebrow in it — 52px that filled a
          1440x800 laptop, where 18vh put the CTA 8px below the fold and the
          scroll cue 12px. The eyebrow is gone, so the 3vh is no longer load
          bearing and 18vh would now fit. It stays at 15vh because the hero
          reads better with the headline a little higher than the page's
          standard rhythm would put it, not because it has to. */}
      <div className="mx-auto w-full max-w-6xl px-4 py-[clamp(7rem,15vh,14rem)] sm:px-6">
        <HeroText
          tagline={
            claim
              ? withAccent(claim)
              : t.rich('tagline', {
                  accent: (chunks) => (
                    <span className="text-jb-500">{chunks}</span>
                  ),
                })
          }
          lead={lead ?? t('lead')}
          showDot={!hasMedia}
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
          the hero would read as a stray rule rather than an invitation.

          Only in the no-media state, and for two reasons. It is positioned
          against the section, so with a media band above it the cue would land
          at the foot of a hero that is taller than the screen — an invitation
          nobody can see, pointing at something they have already scrolled past.
          And it is the one element on this page positioned over another: in the
          media state it is the only thing that could overlap the footage. Not
          rendering it is cheaper than keeping it clear. */}
      {!hasMedia && (
        <span
          aria-hidden="true"
          className="bg-ink-muted/40 pointer-events-none absolute inset-x-0 bottom-10 mx-auto h-10 w-px animate-bounce motion-reduce:hidden"
        />
      )}
    </section>
  )
}
