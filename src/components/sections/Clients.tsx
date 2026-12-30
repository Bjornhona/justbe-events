import { getTranslations } from 'next-intl/server'

import Reveal from '@/components/Reveal'
import Section, {
  LIGHT_TONE_CLASS,
  type LightTone,
} from '@/components/Section'
import { getSiteSettings, type ClientLogo } from '@/sanity/lib/queries'

/** Three is a row; two cleared brands is two brands, not a wall of logos. */
const MIN_LOGOS = 3

/** Six across is the widest row that still reads; more wraps into rows of six. */
const MAX_COLUMNS = 6

/**
 * The tallest a logo may be. Width is capped in CSS at `min(150px, 70%)` — the
 * 70% is what binds on a narrow phone.
 */
const MAX_H = 56

/**
 * One row on desktop, two per row on mobile, hairlines between.
 *
 * The lines are ADDITIVE — a border is only ever added, never added and then
 * removed — so the first row has nothing above it and the first column nothing
 * to its left without a single override. `:not(:nth-child(Nn+1))` is every cell
 * that is not first in its row; `:nth-child(n+N+1)` is every cell below the
 * first row, which never matches at all while the logos fit one row.
 */
const COLUMNS: Record<number, string> = {
  3: 'md:grid-cols-3 md:[&>*:not(:nth-child(3n+1))]:border-l md:[&>*:nth-child(n+4)]:border-t',
  4: 'md:grid-cols-4 md:[&>*:not(:nth-child(4n+1))]:border-l md:[&>*:nth-child(n+5)]:border-t',
  5: 'md:grid-cols-5 md:[&>*:not(:nth-child(5n+1))]:border-l md:[&>*:nth-child(n+6)]:border-t',
  6: 'md:grid-cols-6 md:[&>*:not(:nth-child(6n+1))]:border-l md:[&>*:nth-child(n+7)]:border-t',
}

/**
 * Server Component. The brands, as a row of logos.
 *
 * Permission is the GROQ's business, not this file's: `siteSettingsQuery`
 * filters the array itself, so an uncleared brand has no name and no asset URL
 * in the payload at all. There is nothing here to forget.
 */
export default async function Clients({ tone }: { tone: LightTone }) {
  const [tSections, settings] = await Promise.all([
    getTranslations('Sections'),
    getSiteSettings(),
  ])

  const logos = (settings?.clients ?? []).filter(
    (client): client is ClientLogo & { logo: { url: string } } =>
      Boolean(client.logo?.url),
  )

  if (logos.length < MIN_LOGOS) return null

  const columns = Math.min(logos.length, MAX_COLUMNS)

  // An odd count leaves the last cell alone in its row on mobile, where the
  // grid is two wide — so it takes the whole row rather than sitting in the
  // left half with a half-width line over it.
  const lastSpansRow =
    logos.length % 2 === 1 ? 'max-md:[&>*:last-child]:col-span-2' : ''

  return (
    <Section id="section-clients" tone={tone} heading={tSections('clients')}>
      <Reveal>
        <div
          className={`grid grid-cols-2 [&>*]:border-line max-md:[&>*:nth-child(2n)]:border-l max-md:[&>*:nth-child(n+3)]:border-t ${lastSpansRow} ${COLUMNS[columns]}`}
        >
          {logos.map((client, index) => (
            <div
              key={`${client.name}-${index}`}
              className={`group flex h-28 items-center justify-center p-4 md:h-32 ${LIGHT_TONE_CLASS[tone]}`}
            >
              {/* A plain <img>, not next/image: half of these are SVG, Sanity
                  does not transform SVG, and routing one through the optimizer
                  would mean `dangerouslyAllowSVG` for the whole site. An <img>
                  also cannot run script from an SVG, which that flag can.

                  White artwork: inverted on the light theme so it reads dark,
                  left alone on the dark one. 65% → 100% over 700ms; opacity is
                  not movement, so Reduce Motion has no quarrel with it. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={client.logo.url}
                alt={client.name}
                width={client.logo.width ?? undefined}
                height={client.logo.height ?? undefined}
                style={{ maxHeight: logoHeight(client.logo) }}
                className="h-auto w-auto max-w-[min(150px,70%)] object-contain opacity-65 invert transition-opacity duration-700 group-hover:opacity-100 dark:invert-0"
              />
            </div>
          ))}
        </div>
      </Reveal>
    </Section>
  )
}

/**
 * How tall this logo may be, so that a square mark and a long wordmark read as
 * the same size.
 *
 * Capping every logo at one height is what makes a wide wordmark tower over a
 * square one: at 56px tall a 1:1 mark covers 3 136px² and a 4:1 wordmark covers
 * 12 544px². Equal AREA is the fix — `h = MAX_H / sqrt(ratio)` holds `h · w`
 * at 3 136px² whatever the proportions, so each logo gets the same amount of
 * ink on the page.
 *
 * Two guards on top of it. Portrait and square logos are not made taller than
 * `MAX_H` (hence `max(ratio, 1)`), and nothing is taken below half of it — past
 * 4:1 the area rule starts making a banner-shaped logo genuinely hard to read,
 * and the 150px and 70% width caps take over from there.
 *
 * A logo whose dimensions Sanity could not read gets `MAX_H` and the width caps,
 * which is the old behaviour and never overflows.
 */
function logoHeight(logo: { width?: number | null; height?: number | null }) {
  if (!logo.width || !logo.height) return MAX_H

  const ratio = Math.max(logo.width / logo.height, 1)
  return Math.round(Math.max(MAX_H / 2, MAX_H / Math.sqrt(ratio)))
}

/**
 * Whether this section will render — asked by `page.tsx` before the component
 * runs, because the tone it hands down depends on which sections are in the
 * page. Same question the component asks, so the two cannot disagree.
 */
export async function hasClients(): Promise<boolean> {
  const settings = await getSiteSettings()
  const cleared = (settings?.clients ?? []).filter((client) =>
    Boolean(client.logo?.url),
  )
  return cleared.length >= MIN_LOGOS
}
