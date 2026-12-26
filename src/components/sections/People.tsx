import Image from 'next/image'
import { getLocale } from 'next-intl/server'

import Reveal from '@/components/Reveal'
import Section, { type LightTone } from '@/components/Section'
import { client } from '@/sanity/lib/client'
import { imageSource, urlFor } from '@/sanity/lib/image'
import { pickLocale, type Locale } from '@/sanity/lib/locale'
import { teamQuery, type TeamMember, type TeamQueryResult } from '@/sanity/lib/queries'

/**
 * Server Component. The people, in whichever of two shapes the data asks for.
 *
 * ── ONE PERSON IS NOT A TEAM OF ONE ───────────────────────────────────────
 * Today there is one person, and a three-column grid holding a single square
 * portrait with two empty tracks beside it says "the other two have left"
 * rather than "this is who we are". So one member gets a composition of its
 * own: portrait at about a third of the width, name, role and bio alongside —
 * a founder introduction. Two or more get the grid.
 *
 * Both read off the same documents and the same fields. Nothing has to be
 * migrated, renamed or re-shot when the second person arrives: they are added
 * in the Studio, they consent, and the section becomes a team.
 *
 * The bio only appears in the founder layout. That is deliberate rather than
 * an omission — a grid of cards with paragraphs of uneven length under them
 * ragged out is the thing that makes a team section look unfinished, and a
 * one-line role is what the grid is for.
 *
 * ── THE ONE CONTENT SECTION WITH NO `heading` ─────────────────────────────
 * Every other band passes `Section` a title in the shared label style. This one
 * does not, and "Quiénes somos" sits on `Positioning` instead — the band where
 * the company answers that question about itself. Here the answer is a person,
 * her name is already the heading, and a label above it would be announcing
 * her. So the <h2> below stays an <h2>: it IS this section's title, not a
 * sub-heading of one.
 *
 * That holds for the founder layout AND the grid. With two or more people a
 * title would have something to label and may well be worth adding — it would
 * be `Sections.about` moving down here, not a second copy of it, because two
 * bands cannot both be "who we are".
 *
 * ── CONSENT IS NOT CHECKED HERE ───────────────────────────────────────────
 * There is no `consentGranted` in this file, and there must not be. `teamQuery`
 * filters the documents, so anybody who has not agreed in writing is not in
 * the result at all — see that query, and `TeamMember`, which has no field for
 * the flag to be read from.
 */
export default async function People({ tone }: { tone: LightTone }) {
  const [requestedLocale, members] = await Promise.all([getLocale(), team()])

  // Narrowed rather than cast — see `Pillars`.
  const locale: Locale = requestedLocale === 'en' ? 'en' : 'es'

  // Nobody has consented yet — which is the normal state before the paperwork,
  // not an error. No section, no empty band.
  if (members.length === 0) return null

  return (
    <Section id="equipo" tone={tone}>
      {members.length === 1 ? (
        <Founder member={members[0]} locale={locale} />
      ) : (
        <Team members={members} locale={locale} />
      )}
    </Section>
  )
}

/**
 * The consented team, as both this component and `hasTeam` read it. Matches
 * `Pillars`: plain `client.fetch` with `revalidate`, because `sanityFetch`
 * needs <SanityLive /> mounted in the layout and it is not. Called twice in a
 * render pass, it is still one request — see `Work`.
 */
function team(): Promise<TeamQueryResult> {
  return client.fetch<TeamQueryResult>(teamQuery, {}, { next: { revalidate: 300 } })
}

/** Whether this section will render anything — see `hasWork` for why `page.tsx`
 *  has to know before the component runs. Same question the guard above asks. */
export async function hasTeam(): Promise<boolean> {
  return (await team()).length > 0
}

/** One person, introduced. */
function Founder({ member, locale }: { member: TeamMember; locale: Locale }) {
  const portrait = portraitUrl(member, PORTRAIT_WIDTH, PORTRAIT_HEIGHT)
  const bio = pickLocale(member.bio, locale)

  return (
    // The two halves are the stagger's children: the portrait arrives, then
    // the words. On mobile the grid collapses and the DOM order is the reading
    // order — photo, then name — so nothing has to be reversed.
    <Reveal stagger className="md:grid md:grid-cols-12 md:gap-x-12">
      {portrait && (
        <div className="md:col-span-4">
          {/* 4:5, the standing-portrait ratio, rather than the square the grid
              uses: there is room here for a photograph to be a photograph. */}
          <Image
            src={portrait}
            alt=""
            width={PORTRAIT_WIDTH}
            height={PORTRAIT_HEIGHT}
            sizes={`(min-width: 768px) ${PORTRAIT_WIDTH}px, 100vw`}
            className="w-full object-cover"
          />
        </div>
      )}

      {/* `col-start` is set only when there is a portrait to sit beside. With
          no photo the introduction takes the left of the grid and reads as an
          intentional column, not as text indented past a gap where an image
          failed to load. */}
      <div
        className={
          portrait
            ? 'mt-8 md:col-span-7 md:col-start-6 md:mt-0'
            : 'md:col-span-8'
        }
      >
        <h2 className="font-display text-h2 text-ink font-light text-balance">
          {member.name}
        </h2>
        <p className="text-small text-ink-muted mt-3 font-sans tracking-[0.18em] uppercase">
          {pickLocale(member.role, locale)}
        </p>
        {bio && (
          <p className="text-body text-ink-body mt-8 max-w-prose text-pretty whitespace-pre-line">
            {bio}
          </p>
        )}
      </div>
    </Reveal>
  )
}

/** Two or more: the grid. */
function Team({
  members,
  locale,
}: {
  members: TeamMember[]
  locale: Locale
}) {
  return (
    // The grid is on `Reveal` so each person is a direct child and they arrive
    // one after another — see `Reveal`.
    <Reveal
      stagger
      className="grid grid-cols-1 gap-x-10 gap-y-14 sm:grid-cols-2 md:grid-cols-3"
    >
      {members.map((member) => {
        const portrait = portraitUrl(member, SQUARE_WIDTH, SQUARE_WIDTH)

        return (
          <div key={member._id}>
            {/* No placeholder block when there is no photo. An empty square
                the colour of the band is still a square, and a row where one
                card is a grey box reads as a broken image rather than as a
                person who has not sent a picture yet. The name simply moves
                up. */}
            {portrait && (
              <Image
                src={portrait}
                alt=""
                width={SQUARE_WIDTH}
                height={SQUARE_WIDTH}
                sizes="(min-width: 768px) 33vw, (min-width: 640px) 50vw, 100vw"
                className="mb-5 aspect-square w-full object-cover"
              />
            )}
            <h2 className="font-display text-h3 text-ink font-light text-balance">
              {member.name}
            </h2>
            <p className="text-small text-ink-muted mt-2">
              {pickLocale(member.role, locale)}
            </p>
          </div>
        )
      })}
    </Reveal>
  )
}

/** Intrinsic widths. The URL is built at twice these for a 2x screen. */
const PORTRAIT_WIDTH = 480
const PORTRAIT_HEIGHT = 600 // 4:5
const SQUARE_WIDTH = 420

/**
 * A photo's URL at a given box, or null when the field has no upload behind it
 * — which `imageSource` already answers, so no component has to know what a
 * half-filled image field looks like.
 *
 * `fit('crop')` with both dimensions, not `max`: the field has `hotspot`
 * enabled, and cropping server-side is what makes the hotspot mean anything.
 * These are photographs of faces going into two fixed shapes — a 4:5 standing
 * portrait and a square — and letting CSS do the cropping instead would take
 * the centre of the frame every time, which is how a head ends up out of shot.
 *
 * `alt=""` everywhere this is used, not a description: the name is the next
 * thing in the markup, so a screen reader that announced the portrait too would
 * read the person twice. The photo carries no information the text does not.
 */
function portraitUrl(
  member: TeamMember,
  width: number,
  height: number,
): string | null {
  const source = imageSource(member.photo)
  if (!source) return null

  return urlFor(source)
    .width(width * 2)
    .height(height * 2)
    .fit('crop')
    .auto('format')
    .url()
}
