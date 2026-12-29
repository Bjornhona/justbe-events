import { getLocale, getTranslations } from 'next-intl/server'

import Reveal from '@/components/Reveal'
import Section, { type LightTone } from '@/components/Section'
import {
  ProcessThread,
  StepNumber,
} from '@/components/sections/ProcessThread'
import {
  pickLocale,
  pickLocaleOrNull,
  type Locale,
} from '@/sanity/lib/locale'
import { getSiteSettings, type ProcessStep } from '@/sanity/lib/queries'

/**
 * Server Component. How the work actually goes, in order.
 *
 * ── THE NUMBERS ARE THE POSITION, NOT A FIELD ─────────────────────────────
 * Nothing in the CMS stores "3". The number is where the step sits in the
 * array, which means reordering the steps in the Studio renumbers the page and
 * the two can never disagree. There is no field for Barbara to forget to
 * update, and no way to publish two steps both called 04.
 *
 * Zero-padded, and that is a measure as much as a style: "01" and "08" are the
 * same width, so the left column does not shift from row to row, and a run of
 * single digits at display scale does not read as a bulleted list.
 *
 * ── WHY THE ROW IS A GRID AND THE NUMBER IS NOT IN THE HEADING ────────────
 * The number sits in its own track on desktop and above the title on mobile,
 * which is two positions for one element — the same shape as the hero's dot,
 * and solved the same way: one element, written once, placed by the grid. It
 * stays outside the step's heading so a screen reader announces "Escuchamos"
 * and not "zero one Escuchamos", and it is `aria-hidden` because the order it
 * encodes is already carried by the list itself.
 *
 * `<ol>`, not a stack of <article>s: these are ordered steps, and the ordering
 * is the content. `Reveal` is the list so the rows stay its direct children
 * and stagger one after another — see `Reveal`.
 */
export default async function Process({ tone }: { tone: LightTone }) {
  // `processSteps()` reads the same document `getSiteSettings()` does, so asking
  // for both costs one request: Next memoises identical `fetch`es within a
  // render pass, and the helper exists to keep the empty-state rule in one
  // place, not to be the only way in.
  const [tSections, requestedLocale, steps, settings] = await Promise.all([
    getTranslations('Sections'),
    getLocale(),
    processSteps(),
    getSiteSettings(),
  ])

  // Narrowed rather than cast — see `Pillars`.
  const locale: Locale = requestedLocale === 'en' ? 'en' : 'es'

  // No steps, no section — not an empty band of padding between the services
  // and the work. Same rule as `Work`, `MovingBand`, `Numbers` and `Forbes`.
  if (steps.length === 0) return null

  return (
    // The title is rendered by `Section`, which puts it ABOVE `ProcessThread`
    // rather than inside it — and that is not only tidiness. The thread measures
    // its track from its own wrapper (`offsetWithin`, in `ProcessThread`), so an
    // element added inside that wrapper is an element the measurement has to
    // step over. Outside it, the track still runs from the first number's centre
    // to the last's and the title cannot move it.
    //
    // D3's opening sentence is in that same block, which is why it is safe: it
    // is up to three lines of 60px type added ABOVE the wrapper, so it moves the
    // whole list down the page and changes nothing the thread measures. Put it
    // inside instead and the track would start at the top of a sentence.
    <Section
      id="proceso"
      tone={tone}
      heading={tSections('process')}
      opening={pickLocaleOrNull(settings?.processOpening, locale)}
    >
      {/* The thread runs behind the numbers and lights them as it passes. It is
          a Client Component and these rows are not: they are handed to it as
          children, so every translated title and body is still rendered here on
          the server. Only the numbers themselves cross the boundary.

          `count` rather than letting it count the DOM: with one step there is
          no distance between a first number and a last one, and the thread has
          nothing to draw. See `ProcessThread`. */}
      <ProcessThread count={steps.length}>
        <Reveal stagger as="ol" className="space-y-16 md:space-y-24">
          {steps.map((step, index) => (
            <li key={step._key} className="md:grid md:grid-cols-12 md:gap-x-12">
              {/* The figure, its grid placement and its two colours all live in
                  `StepNumber` — it has to own the classes because it animates
                  between them, and a number whose colour was set here and
                  overridden there would be two files disagreeing. */}
              <StepNumber index={index} />

              {/* Starts at column 3, so the text sits in the eight columns that
                  `Positioning` uses and lines up with the band above it rather
                  than with its own number. */}
              <div className="mt-4 md:col-span-8 md:col-start-3 md:mt-0">
                {/* An <h3>, like the project titles in `Work` and the pillar
                    names in `Pillars`: the section's own title is the <h2> now
                    (see `Section`), and these nest under it. `text-h3`
                    visually, because the number is the display element in this
                    row and two things at `--text-h2` would compete — the size
                    is unchanged by the demotion, since it never came from the
                    tag. */}
                <h3 className="font-sans text-h3 text-ink text-balance">
                  {pickLocale(step.title, locale)}
                </h3>
                <p className="text-body text-ink-muted mt-3 max-w-prose text-pretty">
                  {pickLocale(step.body, locale)}
                </p>
              </div>
            </li>
          ))}
        </Reveal>
      </ProcessThread>
    </Section>
  )
}

/**
 * The steps, as both this component and `hasProcess` read them. `?? []` here
 * rather than at each call site: a settings document that nobody has created
 * yet is "no steps", which is the same answer as an empty array and should not
 * be two shapes. Called twice in a render pass, it is still one request — see
 * `Work`.
 */
async function processSteps(): Promise<ProcessStep[]> {
  const settings = await getSiteSettings()
  return settings?.process ?? []
}

/** Whether this section will render anything — see `hasWork` for why `page.tsx`
 *  has to know before the component runs. Same question the guard above asks. */
export async function hasProcess(): Promise<boolean> {
  return (await processSteps()).length > 0
}
