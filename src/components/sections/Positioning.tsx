import { getLocale, getTranslations } from 'next-intl/server'

import Reveal from '@/components/Reveal'
import Section from '@/components/Section'
import { pickLocaleOrNull, type Locale } from '@/sanity/lib/locale'
import { getSiteSettings } from '@/sanity/lib/queries'

/**
 * Server Component. The company's standing introduction — the promise the rest
 * of the page has to earn — set alone on its band so there is nothing to read
 * it against.
 *
 * The text is `siteSettings.about` when it has any, and the `Positioning.body`
 * catalogue string when it does not. The catalogue is the fallback, not the
 * source. There is no empty state: between the two there is always something to
 * read, so this section always renders.
 *
 * `id` is not in `SECTIONS` — this is not a nav target. It carries one anyway
 * because `Section` needs it, and because a stable fragment is useful to link
 * to from outside.
 */
export default async function Positioning() {
  const [t, requestedLocale, settings] = await Promise.all([
    getTranslations('Positioning'),
    getLocale(),
    getSiteSettings(),
  ])

  // Narrowed rather than cast — see `Pillars`.
  const locale: Locale = requestedLocale === 'en' ? 'en' : 'es'
  const about = pickLocaleOrNull(settings?.about, locale)

  const paragraphs = toParagraphs(about ?? t('body'))

  return (
    <Section id="posicionamiento" tone="alt">
      <Reveal>
        {/* Left-aligned to the content grid, not offset into the right-hand
            columns. The offset was asymmetry with nothing on the other side of
            it: a third of the band left empty reads as a column that failed to
            load rather than as composition. Column 1 is also where the rules
            on the Projects cards begin, so the two sections now start on the
            same vertical — the page has one left edge.

            Eight of twelve, so the paragraphs keep a measure. No `ch` cap: on
            desktop the column is the measure (8/12 of a 1104px container, so
            ~736px); below md the container is. A `40ch` cap would bind at the
            tablet end and go inert at the desktop end, because Satoshi's zero
            is 0.683em and `text-h3` tops out at 32px — 40ch is ~865px there,
            wider than the column. */}
        <div className="md:grid md:grid-cols-12">
          <div className="md:col-span-8">
            {paragraphs.map((paragraph, index) => (
              // `mt-4` between paragraphs and none before the first, which is
              // the spacing body copy uses everywhere else on the site — see
              // the `normal` block in `PortableText`.
              <p
                key={index}
                className="text-h3 text-ink mt-4 text-pretty first:mt-0"
              >
                {paragraph}
              </p>
            ))}
          </div>
        </div>
      </Reveal>
    </Section>
  )
}

/**
 * The `about` field as paragraphs.
 *
 * Splits on any run of newlines, not only on blank ones. `localeText` gives
 * Barbara a four-row textarea with no formatting controls, so a paragraph
 * break is whatever she pressed Return for — and what she actually wrote is
 * four paragraphs separated by a single newline each, with no blank lines at
 * all. Treating only a blank line as a break would have left that text as one
 * block, which is the bug this replaces: `whitespace-pre-line` rendered the
 * breaks, so the four paragraphs ran together with nothing between them.
 *
 * Blank-line-separated text splits identically, so both habits work and
 * neither produces an empty <p>.
 */
function toParagraphs(text: string): string[] {
  return text
    .split(/\n+/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
}
