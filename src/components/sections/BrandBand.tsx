import { getLocale } from 'next-intl/server'

import Reveal from '@/components/Reveal'
import Section from '@/components/Section'
import { withAccent } from '@/lib/accent'
import { pickLocaleOrNull, type Locale } from '@/sanity/lib/locale'
import { getSiteSettings } from '@/sanity/lib/queries'

/**
 * Server Component. One phrase, alone on the turquoise band, directly above the
 * contact form.
 *
 * ── WHAT IT IS ────────────────────────────────────────────────────────────
 * The brief's closing line: "fondo azul Tiffany, logotipo negro" — teal as the
 * hero colour, black type on it. This is that, sized as a band rather than as a
 * logo lockup, placed where the page hands over to the form.
 *
 * It is NOT a third dark band and it is not a section with a turquoise
 * background. The distinction is in the tokens: `tone="brand"` is the one tone
 * whose values do not swap with the theme, so this band is pixel-identical in
 * light and dark while everything above and below it inverts. That is what makes
 * it read as the brand rather than as another chapter of the page — see the
 * tokens in globals.css and `Section`, which carry the reasoning and the
 * contrast figures (black on teal is 6.93:1, AA at any size in both themes).
 *
 * ── NO FALLBACK COPY ──────────────────────────────────────────────────────
 * Same rule as every other band on this page: the phrase was never hardcoded
 * anywhere, so there is nothing to fall back to, and inventing a line for the
 * site to say on Barbara's behalf is the wrong default. Empty field, no section.
 *
 * Because it brings its own ground it takes no part in `page.tsx`'s alternation,
 * which means it can appear and disappear without moving a single tone above it
 * — `Contact` stays `paper` and `People` stays `alt` either way.
 *
 * ── NO MENU ENTRY, NO TITLE ───────────────────────────────────────────────
 * For the reason `Philosophy` and `Numbers` have none: it is a band without a
 * name worth navigating to. The `id` exists because `Section` requires one and
 * because a fragment is cheap, not because anything links to it.
 */
export default async function BrandBand() {
  const [requestedLocale, settings] = await Promise.all([
    getLocale(),
    getSiteSettings(),
  ])

  // Narrowed rather than cast — see `Pillars`.
  const locale: Locale = requestedLocale === 'en' ? 'en' : 'es'
  const brandBand = pickLocaleOrNull(settings?.brandBand, locale)

  if (!brandBand) return null

  return (
    // `standard`, not `tall`, and this is the one place the two bands differ.
    // `Philosophy` is tall because it follows a full-screen hero and the extra
    // space is what stops the two reading as one block. Here the band is a
    // handover between two bands of content, and the standard rhythm is already
    // clamp(7rem, 18vh, 14rem) of air above and below one line — generous by any
    // reading. Going to 1.5x would put the loudest, most saturated field on the
    // page at chapter height, which makes it a destination rather than a beat.
    <Section id="marca" tone="brand">
      <Reveal>
        {/* No colour utility: `tone="brand"` sets `text-on-brand` on the
            section, because the ground and the type are a fixed pair and
            splitting them across two files is how one of them gets forgotten.
            The accent obeys the same rule — `ground="brand"` is the one ground
            where `withAccent` adds no colour at all and the starred word is
            marked by the display italic alone, because there is no teal that
            reads as an accent on teal. See `lib/accent.tsx`.

            No measure cap either, unlike `Philosophy`'s `28ch`. That one is a
            phrase of two or three lines and wants a column; this is one line of
            copy, so a cap would exist only to fold it. The content container's
            `max-w-6xl` is the limit — 1104px, which at the 72px ceiling is
            about thirty characters before it wraps on its own — and
            `text-balance` is what makes it wrap evenly when it does, which on a
            375px phone is always: `--text-h2` still bottoms out at 36px there.
            If a phrase ever needs more than two lines it is not this band. */}
        <p className="font-display text-h2 text-center text-balance">
          {withAccent(brandBand, 'brand')}
        </p>
      </Reveal>
    </Section>
  )
}
