import Image from 'next/image'
import { getLocale, getTranslations } from 'next-intl/server'

import Reveal from '@/components/Reveal'
import Section, { type LightTone } from '@/components/Section'
import { client } from '@/sanity/lib/client'
import { imageSource, urlFor } from '@/sanity/lib/image'
import {
  pickLocale,
  pickLocaleOrNull,
  type Locale,
} from '@/sanity/lib/locale'
import {
  featuredProjectsQuery,
  getSiteSettings,
  type FeaturedProject,
  type FeaturedProjectsQueryResult,
} from '@/sanity/lib/queries'

/** The grid is drawn for four. A fifth featured project is a Studio mistake,
 *  not a layout mode, so it is dropped rather than allowed to unbalance the row. */
const MAX_CARDS = 4

/**
 * Server Component. A photograph over a typographic card — and the type still
 * has to carry the card on its own, because `heroImage` is optional in practice:
 * a project with nothing uploaded renders as it always did, with no grey box
 * and no gap where an image would be. See `heroUrl`.
 *
 * The cards are deliberately not links. There are no project pages to link to,
 * and a card that looks clickable and is not is worse than one that never
 * suggested it — hence no hover lift and no modal either.
 */
export default async function Work({ tone }: { tone: LightTone }) {
  // Two documents, not one: the cards are `project` documents and D3's opening
  // sentence is a field on the settings singleton. The second call is shared
  // with every other section that asks for it — see `getSiteSettings`.
  const [tSections, requestedLocale, projects, settings] = await Promise.all([
    getTranslations('Sections'),
    getLocale(),
    featuredProjects(),
    getSiteSettings(),
  ])

  const locale: Locale = requestedLocale === 'en' ? 'en' : 'es'

  // An empty band with nothing in it reads as a broken page, so the section
  // removes itself instead. `hasWork` is the same decision, asked earlier by
  // `page.tsx` so it can leave this section out of the alternation — see below.
  if (projects.length === 0) return null

  return (
    <Section
      id="section-projects"
      tone={tone}
      heading={tSections('projects')}
      opening={pickLocaleOrNull(settings?.projectsOpening, locale)}
    >
      {/* TWO EQUAL COLUMNS on desktop, one below md.
          This was a 12-column grid with cards alternating 7 and 5 spans, and
          the asymmetry was the point — until the cards grew photographs. A
          photograph is 4:3 of whatever track it lands in, so the 7-column card
          rendered 624×468 and the 5-column one 432×324: same ratio, visibly
          different heights, and the two teal rules beneath them 144px apart.
          Measured, not guessed. Holding the ratio and matching the heights are
          the same requirement as equal tracks, so the split went instead.

          What was gained back: both photographs are 528×396, and the rules are
          one line across the band again — the thing the 7/5 grid had before the
          images arrived. What was lost: rows now break in the same place. If
          the asymmetry is ever wanted back, it has to come from something other
          than track width — alternating which column the card's photo sits in,
          or a card that omits its photograph by design.

          `items-start` is load bearing. Grid items stretch by default, which
          made every card as tall as the tallest in its row — so a one-line
          title sat above a column of empty paper as deep as the difference,
          and the gap under a short card had nothing to do with `gap-y`. Each
          card now takes its own height and the only space between rows is the
          4rem gap. Below md it changes nothing: one card per row means the row
          is already the card's height.

          The grid is on `Reveal` so the cards are its direct children and can
          be staggered — see `Reveal`. */}
      <Reveal
        stagger
        className="grid items-start gap-x-12 gap-y-16 md:grid-cols-2"
      >
        {projects.slice(0, MAX_CARDS).map((project) => {
            const meta = [project.city, project.year].filter(Boolean).join(' · ')

            // `client` is only in the payload when the brand gave written
            // permission — `featuredProjectsQuery` gates it, so there is no
            // check to repeat here. Blank-but-present still falls back.
            const attribution = project.client?.trim()
              ? project.client
              : pickLocale(project.anonymousLabel, locale)

            const hero = heroUrl(project)

            return (
              // `min-w-0` overrides the `min-width: auto` a grid item gets by
              // default, which would otherwise let a long unbreakable word
              // widen its own track and push the row past the container. The
              // longest word the dataset has held is "arquitectura" (~407px at
              // the 72px h2 ceiling), which cleared even the old 432px track —
              // but that was a margin held by the copy, not by the layout, and
              // this makes it the layout's.
              <article key={project._id} className="min-w-0">
                {/* The photograph sits above the rule, not behind the type:
                    the card reads image → rule → title → meta → attribution,
                    and the rule stays the hairline that separates the picture
                    from the words rather than becoming the top of a frame
                    drawn around both.

                    A FIXED 4:3 BOX, not the card's own height. The grid is
                    `items-start`, so a card is exactly as tall as its title
                    needs; an image that filled the card would be a different
                    shape in every row. The ratio is declared on the wrapper and
                    the crop is taken server-side to match it, so the row holds
                    whatever the headlines do.

                    THE BOX IS THE WRAPPER, not the <img>. `aspect-[4/3]` and
                    `overflow-hidden` here, `h-full w-full object-cover` on the
                    image: the wrapper is what guarantees the geometry, and the
                    image fills it and is clipped rather than negotiating a
                    height of its own from the intrinsic ratio next/image writes
                    into its width/height attributes. `object-cover` is why
                    nothing is ever letterboxed or stretched — a file that is
                    not quite 4:3 is cropped to fit, never scaled unevenly.

                    `aspect-[4/3]` and the 4:3 in `heroUrl` are one decision in
                    two places: change both or neither. */}
                {hero && (
                  <div className="mb-6 aspect-[4/3] w-full overflow-hidden">
                    <Image
                      src={hero}
                      alt=""
                      width={HERO_WIDTH}
                      height={HERO_HEIGHT}
                      // Full-bleed-to-the-container below md, where the grid is
                      // a single column; the card's own track above it. 528px
                      // is half of the `max-w-6xl` content width once the 48px
                      // gap is taken out — see the grid comment.
                      sizes={`(min-width: 768px) ${HERO_WIDTH}px, 100vw`}
                      className="h-full w-full object-cover"
                    />
                  </div>
                )}

                {/* `pt-6` belongs to the rule, so it is on this wrapper and not
                    on the <article>: with the padding above the border the
                    photograph would have been pushed down by it, and a card
                    with no photograph would have opened with six units of empty
                    paper. */}
                <div className="border-jb-500 border-t-2 pt-6">
                  {/* `text-balance`, not `text-pretty`: these are three or
                      four words in a narrow column, which is what balancing is
                      for, and it keeps a conjunction at the head of a line
                      rather than orphaned on its own ("Celebración / y
                      conserjería").

                      Balancing cannot rescue a title that simply does not fit.
                      Measured against the old five-column card: "Convención y
                      arquitectura efímera" in a 432px track at the 72px
                      `--text-h2` ceiling needed 435.7px for "Convención y" and
                      457.1px for "y arquitectura", so the "y" fit on neither
                      neighbour's line and stood alone — it missed by 4px. The
                      track is 528px now and that particular title is no longer
                      in the dataset, so the case is recorded rather than
                      re-measured. If a long title ever strands a word again,
                      the lever is a smaller step for card headings, not a
                      wrapping hint here.

                      An <h3> at `--text-h2`: the section's own title is the
                      <h2> now (see `Section`) and the cards nest under it. The
                      size is a step on the type scale and did not come from the
                      tag, so nothing above changes. */}
                  <h3 className="font-display text-h2 text-ink text-balance">
                    {pickLocale(project.eventType, locale)}
                  </h3>

                  {meta !== '' && (
                    <p className="text-small text-ink-muted mt-2">{meta}</p>
                  )}

                  <p className="text-body text-ink-body mt-4">{attribution}</p>
                </div>
              </article>
            )
        })}
      </Reveal>
    </Section>
  )
}

/**
 * The featured projects, as both this component and `hasWork` read them. One
 * function so the query and its cache window are written once; calling it twice
 * in a render pass costs one request, because Next memoises identical `fetch`es
 * — the same assumption `getSiteSettings` is built on.
 */
function featuredProjects(): Promise<FeaturedProjectsQueryResult> {
  return client.fetch<FeaturedProjectsQueryResult>(
    featuredProjectsQuery,
    {},
    { next: { revalidate: 300 } },
  )
}

/**
 * Whether this section will render anything — asked by `page.tsx` BEFORE the
 * component runs, because the tone it hands down depends on which sections are
 * in the page at all. The component keeps its own `return null` rather than
 * trusting the answer: this predicate exists to let the page count the bands,
 * not to decide for the section.
 *
 * It has to stay the same question the component asks. Both read
 * `featuredProjects()` and both ask only about length, which is the whole rule
 * — if the empty state ever grows a condition, it grows here and the component
 * reads it from here.
 */
export async function hasWork(): Promise<boolean> {
  return (await featuredProjects()).length > 0
}

/** A card's photograph at the desktop ceiling: half the `max-w-6xl` content
 *  width (1104px) less the 48px gap. Both columns are this wide — that is the
 *  whole point of the equal grid. The URL is built at twice it for a 2x screen. */
const HERO_WIDTH = 528
const HERO_HEIGHT = 396 // 4:3, matching `aspect-[4/3]` on the wrapper

/**
 * A project's photograph at the card's box, or null when nothing is uploaded —
 * which `imageSource` already answers, so this component does not have to know
 * what a half-filled image field looks like. Null means render no image, not
 * render a broken one: the card falls back to the type-only composition.
 *
 * `fit('crop')` with both dimensions, not `max`, exactly as `People` does it.
 * The field has `hotspot` enabled and cropping server-side is what makes the
 * hotspot mean anything — letting `object-cover` do it instead would take the
 * centre of the frame every time, which is how the subject of an event photo
 * ends up out of shot.
 *
 * `isPlaceholder` is deliberately NOT a gate here, though an older comment in
 * this file proposed one. It is an editor's note with `initialValue: true`, so
 * gating on it would hide every photograph uploaded by anyone who did not think
 * to clear a flag they never set. The render decision is whether there is an
 * upload behind the field.
 *
 * `alt=""` where this is used, not a description: the event type is the next
 * thing in the markup, so a screen reader that announced the photo too would
 * read the project twice. It carries no information the text does not.
 */
function heroUrl(project: FeaturedProject): string | null {
  const source = imageSource(project.heroImage)
  if (!source) return null

  return urlFor(source)
    .width(HERO_WIDTH * 2)
    .height(HERO_HEIGHT * 2)
    .fit('crop')
    .auto('format')
    .url()
}
