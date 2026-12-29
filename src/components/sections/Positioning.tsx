import { getLocale, getTranslations } from 'next-intl/server'

import Reveal from '@/components/Reveal'
import Section, { type LightTone } from '@/components/Section'
import UncoverPhoto from '@/components/UncoverPhoto'
import AboutLead from '@/components/sections/AboutLead'
import { imageSource, urlFor } from '@/sanity/lib/image'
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
 *
 * ── "QUIÉNES SOMOS" TITLES THIS BAND, NOT `People` ─────────────────────────
 * Both could take the name, and this one has it: the introduction is the
 * company answering who it is, and `People` is one person answering for
 * herself — her name is already the heading of that band, and a label above it
 * would be announcing her. `Section` renders the title; see `SectionHeading`.
 */
export default async function Positioning({ tone }: { tone: LightTone }) {
  const [t, tSections, requestedLocale, settings] = await Promise.all([
    getTranslations('Positioning'),
    getTranslations('Sections'),
    getLocale(),
    getSiteSettings(),
  ])

  // Narrowed rather than cast — see `Pillars`.
  const locale: Locale = requestedLocale === 'en' ? 'en' : 'es'
  const about = pickLocaleOrNull(settings?.about, locale)

  // The first paragraph is lit word by word on scroll and the rest fade in as
  // they always have, so they are pulled apart here rather than mapped as one
  // list. `lead` is never undefined: `toParagraphs` is fed the catalogue when
  // the field is empty, and neither can be blank.
  const [lead, ...rest] = toParagraphs(about ?? t('body'))
  const illustration = aboutImageUrl(settings?.aboutImage)

  return (
    <Section
      id="posicionamiento"
      tone={tone}
      heading={tSections('about')}
      opening={pickLocaleOrNull(settings?.aboutOpening, locale)}
    >
      {/* NO `Reveal` AROUND THE WHOLE BAND ANY MORE. Every piece in here now
          brings its own entrance — the lead lights on scroll, the photograph
          uncovers and drifts — and a block-level fade over the top of them
          would be a second animation of things that are already arriving. What
          is left inside a `Reveal` is the one thing that has no entrance of its
          own: the paragraphs after the first. */}

      {/* Left-aligned to the content grid, not offset into the right-hand
          columns. The offset was asymmetry with nothing on the other side of
          it: a third of the band left empty reads as a column that failed to
          load rather than as composition. Column 1 is also where the rules
          on the Projects cards begin, so the two sections now start on the
          same vertical — the page has one left edge.

          ── WITHOUT A PHOTOGRAPH ──────────────────────────────────────────
          Eight of twelve, so the paragraphs keep a measure. No `ch` cap: on
          desktop the column is the measure (8/12 of a 1104px container, so
          ~736px); below md the container is. At `text-lead` that column is
          ~54ch — long for a line, but it is the measure this band has always
          had, and narrowing it is a change to the section rather than to the
          type size. The photograph is what brings it in.

          ── WITH ONE ──────────────────────────────────────────────────────
          Seven and five with a 48px gap, text left. That is finally
          something on the other side of the asymmetry, which is what the
          empty right-hand columns were missing.

          The measure is capped rather than left to the column. 7/12 of 1104
          less the gap is a 624px track, which at `text-lead` is ~46ch — past
          where a line stops being comfortable. `md:max-w-[520px]` brings it
          to ~38ch. The 104px it leaves between the text and the photograph
          is gutter, not a hole: it reads as air between two things rather
          than as a column that failed to fill.

          `md:items-start` keeps the photograph at the top of the band
          whatever the text does beneath it. Without it the grid would
          stretch the image's wrapper to the text's height and the aspect
          ratio would fight the row — the same thing `items-start` is doing
          on Work's card grid.

          Below md the grid collapses and DOM order is reading order: the
          introduction, then the photograph under it. */}
      <div
        className={
          illustration
            ? 'md:grid md:grid-cols-12 md:items-start md:gap-x-12'
            : 'md:grid md:grid-cols-12'
        }
      >
        <div className={illustration ? 'md:col-span-7' : 'md:col-span-8'}>
          {/* `mt-4` between paragraphs and none before the first, which is
              the spacing body copy uses everywhere else on the site — see the
              `normal` block in `PortableText`. The lead carries no top margin
              because it IS the first; the ones after it each carry one,
              which is why `first:mt-0` is gone from that list — the first of
              `rest` is the second paragraph of the band and does want its
              gap. */}
          <AboutLead
            text={lead}
            className={[
              'text-lead text-ink text-pretty',
              illustration ? 'md:max-w-[520px]' : '',
            ]
              .filter(Boolean)
              .join(' ')}
          />

          {rest.length > 0 && (
            <Reveal>
              {rest.map((paragraph, index) => (
                <p
                  key={index}
                  className={[
                    'text-lead text-ink mt-4 text-pretty',
                    illustration ? 'md:max-w-[520px]' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  {paragraph}
                </p>
              ))}
            </Reveal>
          )}
        </div>

        {illustration && (
          // `mt-10` is the stacked spacing only; on the grid the two columns
          // are siblings and the gap does the work.
          <div className="mt-10 md:col-span-5 md:mt-0">
            {/* `drift` and no `hover`: this photograph lags the page inside its
                frame, and nothing about it is interactive. The project cards are
                the other way round — see `Work`. */}
            <UncoverPhoto
              src={illustration}
              width={ABOUT_IMAGE_WIDTH}
              height={ABOUT_IMAGE_HEIGHT}
              sizes={`(min-width: 768px) ${ABOUT_IMAGE_WIDTH}px, 100vw`}
              className="aspect-[4/5] w-full"
              drift
            />
          </div>
        )}
      </div>
    </Section>
  )
}

/** The five-column track at the `max-w-6xl` ceiling, and 4:5 of it — the
 *  standing-portrait ratio `People`'s founder layout uses, for the same reason:
 *  beside a column of text there is room for a photograph to be a photograph.
 *  The URL is built at twice this for a 2x screen. */
const ABOUT_IMAGE_WIDTH = 432
const ABOUT_IMAGE_HEIGHT = 540

/**
 * The introduction's photograph at that box, or null when nothing is uploaded
 * — which `imageSource` already answers. Null means the section renders exactly
 * as it did before the field existed, full measure and one column, rather than
 * holding five columns open for an image that is not coming.
 *
 * `fit('crop')` with both dimensions, not `max`: the field has `hotspot`
 * enabled, and cropping server-side is what makes the hotspot mean anything —
 * the same reasoning, and the same call, as `People`'s `portraitUrl`.
 */
function aboutImageUrl(
  image: Parameters<typeof imageSource>[0],
): string | null {
  const source = imageSource(image)
  if (!source) return null

  return urlFor(source)
    .width(ABOUT_IMAGE_WIDTH * 2)
    .height(ABOUT_IMAGE_HEIGHT * 2)
    .fit('crop')
    .auto('format')
    .url()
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
