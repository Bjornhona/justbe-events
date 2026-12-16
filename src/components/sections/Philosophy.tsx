import { getLocale } from 'next-intl/server'

import Reveal from '@/components/Reveal'
import Section from '@/components/Section'
import { pickLocaleOrNull, type Locale } from '@/sanity/lib/locale'
import { getSiteSettings } from '@/sanity/lib/queries'

/**
 * Server Component. One phrase, alone on the dark band.
 *
 * ── WHY THIS IS ITS OWN SECTION ───────────────────────────────────────────
 * The band used to belong to `Numbers`, which meant the page's one deliberate
 * pause existed only for as long as there were figures to put on it: emptying
 * the four number fields took the dark band with them. The band is the
 * typographic beat, the figures are content that may or may not be ready, and
 * the two are now independent — they do not even sit next to each other any
 * more. This one lands directly after the hero; `Numbers` keeps its own dark
 * section further down, with its own empty-state rule. Neither knows about the
 * other.
 *
 * ── NO FALLBACK COPY ──────────────────────────────────────────────────────
 * Unlike the claim, the lead and the presentation text, this phrase was never
 * hardcoded anywhere — there is nothing to fall back to, and inventing a line
 * for the site to say on Barbara's behalf is the wrong default. Empty field, no
 * section: the page then reads exactly as it does today.
 *
 * `--text-h2` and centred, which is the one place on the page where centring is
 * right: there is a single element in the band, so there is no column edge for
 * it to align to and nothing above or below it to line up with. `text-paper`
 * and the measure are the two rules every dark section follows — see `Section`.
 */
export default async function Philosophy() {
  const [requestedLocale, settings] = await Promise.all([
    getLocale(),
    getSiteSettings(),
  ])

  // Narrowed rather than cast — see `Pillars`.
  const locale: Locale = requestedLocale === 'en' ? 'en' : 'es'
  const philosophy = pickLocaleOrNull(settings?.philosophy, locale)

  if (!philosophy) return null

  return (
    // `tall`, the same multiple the band carried when it was part of `Numbers`:
    // the point of this section is the space around the phrase, so nothing in
    // here should grow to fill it. Coming straight after a hero that is at least
    // a full screen, the space is also what stops the two reading as one block.
    <Section id="filosofia" tone="dark" padding="tall">
      <Reveal>
        {/* `28ch` is a measure for a phrase, not for prose: at `--text-h2` the
            line is 36–72px, so a cap wide enough to be comfortable in body copy
            would never bind. Clash Display's zero is 0.681em, which puts 28ch
            at roughly 690px of the 1104px content box at the top of the clamp —
            two or three lines of display type, centred, which is the shape this
            band is for. */}
        <p className="font-display text-h2 text-paper mx-auto max-w-[28ch] text-center font-light text-balance">
          {philosophy}
        </p>
      </Reveal>
    </Section>
  )
}
