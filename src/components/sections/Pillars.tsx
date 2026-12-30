import { getLocale, getTranslations } from 'next-intl/server'

import Reveal from '@/components/Reveal'
import Section, { type LightTone } from '@/components/Section'
import { client } from '@/sanity/lib/client'
import {
  pickLocale,
  pickLocaleOrNull,
  type Locale,
} from '@/sanity/lib/locale'
import {
  getSiteSettings,
  servicesQuery,
  type Pillar,
  type ServicesQueryResult,
} from '@/sanity/lib/queries'

/**
 * Narrative order, not alphabetical. `servicesQuery` ranks the same way, but
 * the grouping below does not lean on that: the columns are the brand's three
 * pillars whether or not the dataset has a service in each.
 */
const PILLARS = ['imagine', 'build', 'live'] as const satisfies readonly Pillar[]

/**
 * Server Component. The whole Servicios band, which is now two blocks:
 *
 *   THE LIST     the event types, as full-width rows — the weight of the
 *                section, and the only thing in it that reacts to a pointer.
 *   THE BLOCK    "Qué incluye": one intro text, then Imagine / Build / Live as
 *                three small columns with the services under them.
 *
 * ── THE FILE IS STILL CALLED `Pillars` ────────────────────────────────────
 * It describes the second block only, and it stays: the name is load-bearing in
 * `page.tsx`, where `LIGHT_SECTIONS` and the tone record are keyed `pillars`,
 * and renaming it would be four files of churn for no behaviour. The band's own
 * identity is `id="section-services"` and `tSections('services')`, which is what
 * the page and the menu actually read.
 *
 * ── THE THREE NAMES ARE ENGLISH IN BOTH CATALOGUES ────────────────────────
 * `Pillars.*.name` reads "Imagine" / "Build" / "Live" on /es as well as /en.
 * That is not an untranslated string waiting to be finished — it is brand
 * vocabulary, and the three names are the brand's own. Do not "fix" it in
 * `messages/es.json`.
 *
 * It also removed a layout failure rather than papering over one. The Spanish
 * names overflowed their grid tracks at every desktop width: "Construimos"
 * needs ~424px of ink against a ~270px track, so its glyphs ran 97px past the
 * column and collided with "Vivimos" by 56px at 1440. Because `grid-cols-3`
 * compiles to `minmax(0, 1fr)`, the track never widened and nothing scrolled —
 * the words simply overlapped. At the smaller size this block uses now there is
 * far more room, but the argument is unchanged and so is the vocabulary.
 *
 * ── WHAT THE PILLARS GAVE UP ──────────────────────────────────────────────
 * They used to BE this section: three `--text-h2` names in jb-600, one per
 * column, with the services beneath them. The list took that role, so the
 * pillars became the quiet block at the foot of the band — 24px, `text-ink`,
 * no hover. The teal went with the weight: it is on the row numbers and the row
 * hover now, and a 24px jb-600 heading would have been 3.64:1 sitting exactly on
 * the 24px large-text boundary, which is a figure to avoid rather than defend.
 *
 * There was also going to be a photograph per pillar, fading in under the
 * pointer. It was never built and the step that replaced N5 dropped it; see
 * `siteSettings`, where the fields would have gone.
 */
export default async function Pillars({ tone }: { tone: LightTone }) {
  // Two documents, not one: the services are their own `service` documents, and
  // everything else this section reads — the opening sentence, the rows and the
  // intro — is on the settings singleton. The second call is shared with every
  // other section that asks for it, so it costs no extra round trip.
  const [t, tSections, requestedLocale, services, settings] = await Promise.all([
    getTranslations('Pillars'),
    getTranslations('Sections'),
    getLocale(),
    // Matches Footer: plain `client.fetch` with `revalidate`, because
    // `sanityFetch` needs <SanityLive /> mounted in the layout and it is not.
    client.fetch<ServicesQueryResult>(
      servicesQuery,
      {},
      { next: { revalidate: 300 } },
    ),
    getSiteSettings(),
  ])

  // `getLocale()` is typed as a bare string. Narrowing rather than casting
  // keeps this total: anything unexpected falls back to Spanish, which is the
  // same rule `pickLocale` applies to the fields themselves.
  const locale: Locale = requestedLocale === 'en' ? 'en' : 'es'

  // An empty list is not an empty section: the three pillars are hardcoded, so
  // the block below always has something to show and this band always renders.
  // The rows simply are not there.
  const rows = settings?.eventTypes ?? []
  const includes = toParagraphs(
    pickLocaleOrNull(settings?.servicesIncludes, locale),
  )

  return (
    <Section
      id="section-services"
      tone={tone}
      heading={tSections('services')}
      opening={pickLocaleOrNull(settings?.servicesOpening, locale)}
    >
      {rows.length > 0 && (
        /* `divide-y` draws the lines between the rows, `border-y` the two at
           the ends; both read `--color-line`. `md:mt-8` is 32px on top of the
           48px `SectionHeading` already carries as `mb-12` — 80px from the
           opening sentence down to the first line.
           `Reveal` is the list so the rows stagger as its direct children. */
        <Reveal
          stagger
          className="divide-line border-line divide-y border-y md:mt-8"
        >
          {rows.map((row, index) => (
            <article
              key={row._key}
              // `group` is for the hover and nothing else: there is nothing to
              // press, so no `data-cursor` and no `cursor-pointer`.
              className="group py-10 md:grid md:grid-cols-12 md:items-center md:gap-4"
            >
              {/* Counted from the array's order, so no stored number can
                  disagree with its row. `aria-hidden`: it names a position a
                  screen reader is already walking as a list of articles. */}
              <p
                aria-hidden="true"
                className="text-jb-700 font-sans text-xs md:col-span-1"
              >
                {String(index + 1).padStart(2, '0')}
              </p>

              {/* `whitespace-nowrap`: the name is one line from `md` up, and
                  the clamp is what keeps it inside its seven columns.

                  Hover, desktop only: 16px right, italic, teal. `motion-safe:`
                  on the translate alone — a colour and a letterform are not
                  motion. `transition-[translate,color]` and not
                  `transition-all`, because Tailwind writes `translate-x-*` to
                  `translate` rather than to `transform`. */}
              <h3 className="font-display text-ink mt-2 text-[clamp(2rem,4.8vw,4.5rem)] leading-none tracking-[-0.02em] transition-[translate,color] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] md:col-span-7 md:mt-0 md:whitespace-nowrap md:group-hover:text-jb-700 md:group-hover:italic md:motion-safe:group-hover:translate-x-4">
                {pickLocale(row.name, locale)}
              </h3>

              {/* Below the name on mobile, in the last four columns above it. */}
              {row.description && (
                <p className="text-ink-body mt-4 font-sans text-sm leading-[1.6] font-light md:col-span-4 md:mt-0">
                  {pickLocale(row.description, locale)}
                </p>
              )}
            </article>
          ))}
        </Reveal>
      )}

      {/* ── THE QUIETER BLOCK ───────────────────────────────────────────────
          `mt-24` only when there are rows above it to be separated from: with
          an empty list this block IS the section, and a top margin would open a
          gap between the opening sentence and the only content there is. */}
      <div className={rows.length > 0 ? 'mt-24 md:mt-32' : ''}>
        {includes.length > 0 && (
          <Reveal>
            {includes.map((paragraph, index) => (
              // `max-w-[60ch]` rather than the container: this is the one piece
              // of prose in the band, and a measure is what stops it running the
              // full 1104px as a single line of 20px type.
              <p
                key={index}
                className="text-lead text-ink-body mt-4 max-w-[60ch] text-pretty first:mt-0"
              >
                {paragraph}
              </p>
            ))}
          </Reveal>
        )}

        {/* The grid is on `Reveal` so the three columns are its direct children
            and can be staggered individually — see `Reveal`. */}
        <Reveal
          stagger
          className={[
            'grid gap-10 md:grid-cols-3 md:gap-12',
            includes.length > 0 ? 'mt-14' : '',
          ]
            .filter(Boolean)
            .join(' ')}
        >
          {PILLARS.map((pillar) => {
            const items = services.filter((s) => s.pillar === pillar)

            return (
              <div key={pillar}>
                {/* 24px flat, not a clamp. Everything above `--text-h3` on this
                    site is fluid because headings are the effect; this is a
                    column label in a block whose whole job is to be quiet, and
                    a label that grew with the viewport would start competing
                    with the names above it again.

                    `text-ink`, not the jb-600 these names used to carry. See the
                    note at the top of the file: the teal followed the weight to
                    the list, and jb-600 at 24px sits exactly on the large-text
                    boundary at 3.64:1.

                    AN <h3> AT 24px: the section's own title is the <h2> (see
                    `Section`), so these nest under it. The rows above are also
                    <h3>s — the two blocks are siblings in the band, not parent
                    and child, which is what the outline should say. */}
                <h3 className="font-display text-ink text-[1.5rem] leading-tight">
                  {t(`${pillar}.name`)}
                </h3>
                <p className="text-small text-ink-muted mt-2">
                  {t(`${pillar}.description`)}
                </p>

                {items.length > 0 && (
                  <ul className="text-small text-ink-body mt-5 space-y-1.5">
                    {items.map((service) => (
                      <li key={service._id}>
                        {pickLocale(service.title, locale)}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )
          })}
        </Reveal>
      </div>
    </Section>
  )
}

/**
 * The intro as paragraphs, or an empty list when the field is empty.
 *
 * Splits on any run of newlines, not only on blank ones, which is the rule
 * `Positioning` arrived at the hard way for the same kind of field: a
 * `localeText` gives Barbara a plain textarea, so a paragraph break is whatever
 * she pressed Return for, and treating only a blank line as a break left four
 * paragraphs rendered as one block. Blank-line-separated text splits
 * identically, so both habits work and neither produces an empty <p>.
 *
 * Two copies of three lines, and they stay two for now: a third caller is what
 * would move this to `lib/`, and inventing the shared module for the second is
 * how a helper ends up somewhere nobody looks for it.
 */
function toParagraphs(text: string | null): string[] {
  if (!text) return []

  return text
    .split(/\n+/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
}
