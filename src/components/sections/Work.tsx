import { getLocale, getTranslations } from 'next-intl/server'

import Reveal from '@/components/Reveal'
import Section, { type LightTone } from '@/components/Section'
import UncoverPhoto from '@/components/UncoverPhoto'
import { MENU_LABEL_CLASS } from '@/components/header/sections'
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

/**
 * Six, which N4 raised from four.
 *
 * It is not an arbitrary ceiling and it is not "as many as Barbara likes"
 * either: the step asks for this to work "with three, four and six projects",
 * so six is the largest layout that has been reasoned about, and `SHAPES` below
 * is a cycle of four — at six, each column holds three cards and no two cards in
 * a row share a shape. A seventh is a Studio mistake rather than a layout mode,
 * so it is dropped rather than allowed to land somewhere nobody looked.
 */
const MAX_CARDS = 6

/**
 * The magazine. One entry per card, cycled by index.
 *
 * "Photos have different widths and heights" is two separate variations and this
 * is both of them: `aspect` changes the height for a given width, and `share`
 * changes the width within the column. A card whose photograph is 74% of its
 * column reads as a different object from one at full width, which is the whole
 * point — without the width variation four different aspect ratios still line up
 * as four photographs in two tidy columns.
 *
 * FOUR ENTRIES, CYCLED, AND THE CYCLE IS WHY IT IS FOUR. Cards alternate
 * columns, so the left column takes the even indices and the right the odd ones.
 * With a cycle of four, the left column draws shapes 0, 2, 0 and the right draws
 * 1, 3, 1: each column varies down its own length, and a row never holds two
 * cards of the same shape. A cycle of three or six would put matching shapes
 * side by side in some row.
 *
 * EACH SHAPE IS ONE DECISION WRITTEN TWICE, and the pairs are kept in the same
 * object rather than in parallel arrays so they cannot fall out of step: a
 * fifth entry added to one list and forgotten in the other would be a card
 * whose crop and whose box were different shapes, which `object-cover` trims
 * silently rather than reporting.
 *
 *   aspect / ratio   the class the browser lays out, and the number the
 *                    server-side crop is built from
 *   track  / share   the class that sizes the box, and the number the crop and
 *                    the `sizes` hint are built from
 *
 * Tailwind scans source text, so neither class can be built from its number at
 * runtime — spelling them out beside each other is as close as they can get.
 *
 * `track` IS `md:` ONLY, so below the breakpoint every photograph is the full
 * width of the single column. The step asks for "one column" on mobile and that
 * is what one column means: a 74% photograph on a 375px phone is a 101px strip
 * of empty paper down the right of the card, which reads as a layout that failed
 * rather than as composition. The magazine is a desktop figure.
 *
 * Every photograph stays FLUSH LEFT in its column whatever its share, and the
 * rule and the type under it stay the full column width. That is deliberate:
 * `Positioning`'s note records that the page has one left edge and that the
 * project cards are where it is measured from. The photographs vary to the
 * right of it, never across it.
 */
const SHAPES = [
  { aspect: 'aspect-[4/5]', ratio: 4 / 5, track: 'md:w-full', share: 1 },
  { aspect: 'aspect-[5/4]', ratio: 5 / 4, track: 'md:w-[82%]', share: 0.82 },
  { aspect: 'aspect-[1/1]', ratio: 1, track: 'md:w-[92%]', share: 0.92 },
  { aspect: 'aspect-[3/4]', ratio: 3 / 4, track: 'md:w-[74%]', share: 0.74 },
] as const

/**
 * One column at the container's ceiling: half of 1520px less the 64px gutter.
 * Every photograph is some `share` of this, and the crop is built from it.
 */
const COLUMN = 728

/**
 * I, II, III… for the card's number. A lookup rather than an algorithm because
 * the range is one to `MAX_CARDS` and a general converter would be more code
 * than the six answers it can give. The fallback is the arabic number, which is
 * what a seventh card would show if `MAX_CARDS` ever rose without this list.
 */
const NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI'] as const

function numeral(index: number): string {
  return NUMERALS[index] ?? String(index + 1)
}

/**
 * Server Component. A photograph over a typographic card — and the type still
 * has to carry the card on its own, because `heroImage` is optional in practice:
 * a project with nothing uploaded renders with no grey box and no gap where an
 * image would be. See `heroUrl`.
 *
 * ── THE CARDS ARE STILL NOT LINKS, AND N4 MAKES THAT HARDER ───────────────
 * There are no project pages to link to, and a card that looks clickable and is
 * not is worse than one that never suggested it. N4 adds a hover effect, which
 * is the first thing on these cards that could be mistaken for an affordance,
 * so the two halves of "not a link" are now worth stating as rules rather than
 * as the absence of code:
 *
 *   NO `data-cursor`   the cursor ring opens over anything carrying that
 *                      attribute (see `CursorDot`), and a ring around a card
 *                      that cannot be pressed is the page telling a lie.
 *   NO `cursor-pointer` same, in the native cursor. The I-beam over the text is
 *                      the honest answer: the words are selectable and that is
 *                      all they are.
 *
 * The `group` class on the <article> is what the hover is keyed off, and it is
 * the only thing the wrapper contributes — it is not a focus or a press target
 * and must not become one without project pages behind it.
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
      {/* TWO COLUMNS on desktop, one below md, laid out like a magazine.

          ── WHY THE ASYMMETRY IS IN THE PHOTOGRAPHS AND NOT THE TRACKS ────
          This was a 12-column grid with cards alternating 7 and 5 spans, and the
          asymmetry was the point — until the cards grew photographs. A
          photograph is a fixed ratio of whatever track it lands in, so the
          7-column card rendered 624×468 and the 5-column one 432×324: same
          ratio, visibly different heights, and the two teal rules 144px apart.
          Measured, not guessed. The tracks went equal, and the old comment here
          said outright what would have to happen if the asymmetry were ever
          wanted back: "it has to come from something other than track width".

          This is that. The tracks stay equal, so the rules still line up across
          the band and the left edge is one edge; the variation is in each
          photograph's own ratio and its share of the column — see `SHAPES`. Four
          shapes over two columns is what makes it read as a magazine rather than
          as a table of photographs.

          ── THE RIGHT COLUMN STARTS LOWER ────────────────────────────────
          `md:mt-40` on every odd-index card, which is the one thing here that
          wants reading carefully. It is not a running offset — grid rows are
          independent, so this does not accumulate down the page; each card in
          the right-hand column simply sits 10rem below its row partner. The
          effect is a right column that begins lower and stays out of step, which
          is what the step asks for, and the cost is that a row is still a row:
          cards pair up horizontally even though they no longer look alike. True
          independent column flow would need either two separate column
          containers — which scrambles the reading order on mobile, where DOM
          order IS the order — or row spans proportional to heights nobody can
          know server-side. The pairing is the price of keeping the order right.

          `items-start` is load bearing. Grid items stretch by default, which
          made every card as tall as the tallest in its row — so a one-line title
          sat above a column of empty paper as deep as the difference. Each card
          now takes its own height.

          `gap-y-28` is the "plenty of space between projects" the step asks for,
          and `gap-x-16` is the 64px gutter `COLUMN` is measured against.

          ── NO `Reveal` AROUND THE CARDS ─────────────────────────────────
          It used to be `Reveal stagger` with the grid on it, so the cards were
          its direct children and faded up in sequence. The photographs have
          their own entrance now — they uncover — and a block-level fade over the
          top of that would be a second animation of something already arriving.
          Same call as `Positioning` made in N6. What is left inside a `Reveal` is
          the type under each photograph, per card, which has no entrance of its
          own. */}
      <div className="grid items-start gap-x-16 gap-y-28 md:grid-cols-2">
        {projects.slice(0, MAX_CARDS).map((project, index) => {
            const meta = [project.city, project.year].filter(Boolean).join(' · ')

            // `client` is only in the payload when the brand gave written
            // permission — `featuredProjectsQuery` gates it, so there is no
            // check to repeat here. Blank-but-present still falls back.
            const attribution = project.client?.trim()
              ? project.client
              : pickLocale(project.anonymousLabel, locale)

            const shape = SHAPES[index % SHAPES.length]
            const hero = heroUrl(project, shape.ratio, shape.share)

            return (
              // `min-w-0` overrides the `min-width: auto` a grid item gets by
              // default, which would otherwise let a long unbreakable word
              // widen its own track and push the row past the container. The
              // longest word the dataset has held is "arquitectura" (~407px at
              // the 72px h2 ceiling), which cleared even the old 432px track —
              // but that was a margin held by the copy, not by the layout, and
              // this makes it the layout's.
              <article
                key={project._id}
                // `group` for the hover, and nothing else — see the note at the
                // top of this file about what it must not become.
                //
                // `md:mt-40` on the odd indices is the right column starting
                // lower. It is on the CARD rather than on a column container
                // because there are no column containers: see the grid comment.
                className={[
                  'group min-w-0',
                  index % 2 === 1 ? 'md:mt-40' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                {/* The photograph sits above the rule, not behind the type: the
                    card reads image → rule → number → name → place → text, and
                    the rule stays the hairline that separates the picture from
                    the words rather than becoming the top of a frame drawn
                    around both.

                    THE BOX IS THE FRAME, not the <img>: the aspect class and the
                    clip live on `UncoverPhoto`'s own wrapper, and the image fills
                    it with `object-cover` rather than negotiating a height from
                    the intrinsic ratio next/image writes into its attributes.
                    `object-cover` is why nothing is ever letterboxed or stretched
                    — a file that is not quite the shape is cropped to fit, never
                    scaled unevenly.

                    The width is the card's `share` of the column and the box is
                    flush left; the rule below runs the full column. See `SHAPES`
                    for why the variation is on this side of the left edge only.

                    `hover` and no `drift`: N4 asks for a zoom to 1.04 under the
                    pointer, and nothing here lags the page. `Positioning`'s
                    photograph is the other way round. */}
                {hero && (
                  <div className={`mb-6 w-full ${shape.track}`}>
                    <UncoverPhoto
                      src={hero}
                      width={Math.round(COLUMN * shape.share)}
                      height={Math.round((COLUMN * shape.share) / shape.ratio)}
                      // Its share of the column above md; the full container
                      // below it, where the grid is one column and `track` does
                      // not apply.
                      sizes={`(min-width: 768px) ${Math.round(COLUMN * shape.share)}px, 100vw`}
                      className={`w-full ${shape.aspect}`}
                      hover
                    />
                  </div>
                )}

                {/* `pt-6` belongs to the rule, so it is on this wrapper and not
                    on the <article>: with the padding above the border the
                    photograph would have been pushed down by it, and a card
                    with no photograph would have opened with six units of empty
                    paper. */}
                <Reveal>
                  <div className="border-jb-500 border-t-2 pt-6">
                    {/* The number. Decorative in the strictest sense — it says
                        the card's position in a list a sighted reader can
                        already see, and announcing "one" before every project
                        would be reading the layout aloud. The <article>s are
                        the structure a screen reader navigates by.

                        Display italic rather than Satoshi: it is one or two
                        letterforms, and the roman numerals in a Didone italic
                        are a mark rather than a measurement. `text-small` keeps
                        it genuinely small against the 30px name below it. */}
                    <p
                      aria-hidden="true"
                      className="text-small text-jb-700 font-display italic"
                    >
                      {numeral(index)}
                    </p>

                    {/* `text-h3` — about 30px at the desktop ceiling, which is
                        N4's figure, and down from `text-h2` where this used to
                        sit. That drop also retires a problem the old comment
                        here recorded at length: "Convención y arquitectura
                        efímera" stranded its "y" on a line of its own in a 432px
                        track at the 72px h2 ceiling, missing by 4px. At this
                        step the same title has about twice the room per line, so
                        the case is closed rather than re-measured.

                        `text-balance`, not `text-pretty`: three or four words in
                        a narrow column is what balancing is for, and it keeps a
                        conjunction at the head of a line rather than orphaned.

                        An <h3> at `--text-h3`: the section's own title is the
                        <h2> (see `Section`) and the cards nest under it. The
                        size is a step on the type scale and did not come from
                        the tag.

                        The teal on hover is `text-jb-700`, the page ground's
                        accent — the same teal the numeral above it already
                        carries, so hovering brings the name into the number's
                        colour rather than introducing a third. `transition-colors`
                        and NOT `motion-safe:`: a colour change is not movement,
                        so Reduce Motion has no quarrel with it, and the sweep in
                        `globals.css` only ever switches off transforms. */}
                    <h3 className="font-display text-h3 text-ink mt-2 text-balance transition-colors duration-500 group-hover:text-jb-700">
                      {pickLocale(project.eventType, locale)}
                    </h3>

                    {/* The city and year in the menu style — 12px Satoshi,
                        uppercase, tracked 0.18em. `MENU_LABEL_CLASS` is imported
                        rather than retyped so this cannot drift from the header;
                        it is the one type style on the site that is shared
                        across two unrelated parts of the page, which is exactly
                        why it is a constant. `text-ink-muted` is 5.93:1 on paper
                        and 5.16:1 on paper-alt in the light theme, AA at 12px on
                        both of this section's grounds. */}
                    {meta !== '' && (
                      <p
                        className={`${MENU_LABEL_CLASS} text-ink-muted mt-3`}
                      >
                        {meta}
                      </p>
                    )}

                    <p className="text-body text-ink-body mt-4">
                      {attribution}
                    </p>
                  </div>
                </Reveal>
              </article>
            )
        })}
      </div>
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

/**
 * A project's photograph cropped to ITS OWN card's shape, or null when nothing
 * is uploaded — which `imageSource` already answers, so this component does not
 * have to know what a half-filled image field looks like. Null means render no
 * image, not render a broken one: the card falls back to the type-only
 * composition.
 *
 * `ratio` and `share` come from `SHAPES`, which is why this takes them rather
 * than reading a pair of constants: since N4 there is no single card box. Every
 * card asks for the crop its own frame will lay out, built at twice the rendered
 * size for a 2x screen.
 *
 * `fit('crop')` with both dimensions, not `max`, exactly as `People` does it.
 * The field has `hotspot` enabled and cropping server-side is what makes the
 * hotspot mean anything — letting `object-cover` do it instead would take the
 * centre of the frame every time, which is how the subject of an event photo
 * ends up out of shot. It matters more now than it did at a single 4:3: a 3/4
 * card and a 5/4 card want very different thirds of the same upload.
 *
 * `isPlaceholder` is deliberately NOT a gate here, though an older comment in
 * this file proposed one. It is an editor's note with `initialValue: true`, so
 * gating on it would hide every photograph uploaded by anyone who did not think
 * to clear a flag they never set. The render decision is whether there is an
 * upload behind the field.
 *
 * `alt` is left empty where this is used, not given a description: the event
 * type is the next thing in the markup, so a screen reader that announced the
 * photo too would read the project twice. See `UncoverPhoto`, which takes it out
 * of the accessibility tree rather than announcing an unlabelled graphic.
 */
function heroUrl(
  project: FeaturedProject,
  ratio: number,
  share: number,
): string | null {
  const source = imageSource(project.heroImage)
  if (!source) return null

  const width = Math.round(COLUMN * share)

  return urlFor(source)
    .width(width * 2)
    .height(Math.round((width / ratio) * 2))
    .fit('crop')
    .auto('format')
    .url()
}
