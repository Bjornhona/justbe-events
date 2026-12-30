import type { Metadata } from 'next'

import { toLocale } from '@/i18n/routing'
import { alternates } from '@/lib/alternates'
import type { LightTone } from '@/components/Section'
import Clients, { hasClients } from '@/components/sections/Clients'
import Contact from '@/components/sections/Contact'
import Forbes, { hasPress } from '@/components/sections/Forbes'
import Hero from '@/components/sections/Hero'
import MovingBand from '@/components/sections/MovingBand'
import Numbers from '@/components/sections/Numbers'
import People, { hasTeam } from '@/components/sections/People'
import Pillars from '@/components/sections/Pillars'
import Positioning from '@/components/sections/Positioning'
import Process, { hasProcess } from '@/components/sections/Process'
import Work, { hasWork } from '@/components/sections/Work'

/**
 * Only the canonical and hreflang links. The title, description and sharing
 * image are the layout's, and the home page is the one page that should not
 * override them: `defaultSeo` describes the site, and the site's front door is
 * what it describes.
 *
 * It is set here rather than in the layout because the layout cannot know which
 * route below it is rendering, and a canonical URL is a statement about one
 * page. A layout-wide `alternates` would have every 404 under /es claiming to
 * be the home page.
 */
export async function generateMetadata({
  params,
}: PageProps<'/[locale]'>): Promise<Metadata> {
  const { locale } = await params

  return { alternates: alternates('/', toLocale(locale)) }
}

/**
 * The sections on the light ground, in page order — and the only thing this
 * list is for is deciding which of them is `paper` and which is `alt`.
 *
 * `Hero`, `MovingBand`, `Numbers` and `Contact` are deliberately absent, and for
 * three different reasons. `Numbers` brings a ground of its own and takes no
 * part in the alternation. `Contact` is the anchor the alternation is measured
 * from. `Hero` and `MovingBand` are the interesting pair: both are usually
 * painted on the page's OWN ground, so they could be in this list, and neither
 * belongs in it — the hero is the top of the page and the band is one line of
 * type that crosses it. Being a position in a sequence of chapters is the thing
 * they are not, and the hairline between two `page` grounds is what marks their
 * edges instead. See `globals.css`.
 *
 * ── WHY IT MATTERS THAT A BAND CAN BE EMPTY ───────────────────────────────
 * The clearest case of it used to be the turquoise band above `Contact`: it
 * could be switched off from the Studio, and had it been in this list, doing so
 * would have flipped the tone of every section above it. The band is gone and
 * the argument is not — `MovingBand` is exactly the same shape of thing, one
 * field away from not rendering, and the page either side of it is unchanged
 * whether it does or not.
 */
const LIGHT_SECTIONS = [
  'positioning',
  'pillars',
  'process',
  'work',
  'clients',
  'press',
  'people',
] as const

type LightSection = (typeof LIGHT_SECTIONS)[number]

/**
 * Assigns `paper` / `alt` down the page, counting only the sections that will
 * actually render.
 *
 * ── WHY THIS IS NOT A LIST OF HARDCODED TONES ─────────────────────────────
 * Six of these sections hide themselves when the dataset has nothing for them,
 * and a tone written into the section is a tone chosen for a page that may not
 * exist. Measured against the dataset as it stands — `Numbers` and `Forbes`
 * empty, everything else rendering — the hardcoded tones produced two merged
 * pairs, not one: `Pillars` and `Process` both `paper`, and `Work` and `People`
 * both `alt` with the two empty sections that used to separate them gone. Since
 * alternating tone is the ONLY thing separating one section from the next (see
 * `Section`), each pair read as a single band twice the height. The alternation
 * has to be computed against what renders, which is why it lives here and not in
 * nine separate files.
 *
 * ── IT IS COUNTED UPWARDS, FROM `Contact` ─────────────────────────────────
 * The page does not end at `Contact`: the footer follows, it is `bg-paper-alt`,
 * and it is not ours to re-tone. So `Contact` is always `paper` — the one fixed
 * term — and the alternation is counted up from it. Everything above falls out
 * of that: the section before `Contact` is `alt`, the one before that `paper`,
 * and so on up the page.
 *
 * Counting down from the top instead would make the first section the fixed
 * term and leave `Contact` wherever the parity landed — which is `alt` against
 * an `alt` footer half the time, by exactly the mechanism this function exists
 * to remove. The footer's `border-t border-line` is no help there: `--color-line`
 * is 1.44:1 on the dark theme's ground, a hairline and nothing more.
 *
 * ── WHAT IT DOES NOT FIX: THE HERO BOUNDARY ───────────────────────────────
 * With one fixed anchor at the bottom and a section count that moves, the top
 * boundary is where the parity has to land, and `Hero` is `bg-paper` in two of
 * its three variants. So `Positioning` can come out `paper` directly below a
 * `paper` hero. Three things have to coincide for it to show: `MovingBand` —
 * which normally sits between them — is empty, the hero is not the
 * image-overlay variant, and the parity lands that way. It cannot be solved
 * from here: a second fixed anchor and a variable count cannot both hold, and
 * forcing it would need an extra tone change somewhere in the middle, which is
 * the problem and not the fix. If that boundary ever needs marking it wants a
 * rule or the hero's own closing edge, not a tone.
 *
 * Since B1 the band in the middle is no help with it either, and that is a
 * change worth naming: the old dark band interrupted the page, so when it
 * rendered the parity question never reached the eye. `MovingBand` is
 * `bg-paper`, so a `paper` hero, the band and a `paper` `Positioning` are three
 * sections of the same ground in a row. All of them are separated by the
 * hairline, which is exactly the answer the paragraph above asks for.
 *
 * A section that will not render still gets a tone — it simply never reads it,
 * because it returns null before `Section`. What matters is that it does not
 * advance the alternation, so the sections either side of a hidden one land on
 * opposite tones rather than matching.
 */
function alternateUpFrom(
  contact: LightTone,
  renders: Record<LightSection, boolean>,
): Record<LightSection, LightTone> {
  const tones = {} as Record<LightSection, LightTone>
  let next: LightTone = contact === 'paper' ? 'alt' : 'paper'

  for (let i = LIGHT_SECTIONS.length - 1; i >= 0; i--) {
    const section = LIGHT_SECTIONS[i]
    tones[section] = next
    if (renders[section]) next = next === 'alt' ? 'paper' : 'alt'
  }

  return tones
}

/**
 * A fragment, not a wrapper element: every section is full-bleed and brings its
 * own background, and the layout already provides the <main> around them.
 *
 * ── THE ORDER ─────────────────────────────────────────────────────────────
 * `MovingBand` comes second, straight off the back of the hero: the phrase is
 * what the claim means, so it is read while the claim is still in the room,
 * before the page starts explaining what the company does. B1 put the moving
 * band in the place the dark one held, off the same field — same position, same
 * job, and no longer an interruption. `Numbers` is now the page's one dark
 * band, further down under the work, and the two no longer have anything to do
 * with each other: one is a line of type on the page ground, the other is the
 * single place the page stops.
 *
 * `People` is last before the contact form on purpose: the page ends on the
 * person you would be writing to, and it now runs straight into `Contacto`.
 * There was a turquoise band between the two — a third kind of band, neither
 * the page ground nor the interruption, identical in both themes so that it
 * read as the mark rather than as a section, placed where the page stopped
 * talking and asked. It is gone, and with it `Section`'s `brand` tone and the
 * accent ground that went with it. Both of those files keep the reasoning
 * against the day something wants to be a non-themed brand surface again.
 *
 * ── THE TONES ─────────────────────────────────────────────────────────────
 * Assigned here rather than per section, over the sections that actually render
 * — see `alternateUpFrom`, which is where the reasoning is. Nothing below picks
 * its own light tone any more, and nothing below should: a section cannot know
 * what its neighbours did, and on this page the neighbours are the content.
 *
 * `Pillars` and `Process` used to be `paper` and `paper` on purpose — what we
 * do, then how we do it, reading as one passage. That is gone, and deliberately:
 * it was one of the two merged pairs on the page and indistinguishable from the
 * other, which was an accident. There is no way to tell a shared band that was
 * meant from one that was not by looking at it, so the page could not keep the
 * first without also keeping the second. If the pairing is wanted back it has to
 * be said in a way the alternation can see — a flag on the section that joins it
 * to the one above — not by leaving two tones equal and hoping.
 */
export default async function Home() {
  // Asked before the sections render, because a section's tone depends on which
  // of its neighbours are in the page at all. Each of these reads the same
  // query its section does, so this costs no extra requests — Next memoises
  // identical `fetch`es within a render pass.
  const [process, work, clients, press, people] = await Promise.all([
    hasProcess(),
    hasWork(),
    hasClients(),
    hasPress(),
    hasTeam(),
  ])

  const tone = alternateUpFrom('paper', {
    positioning: true, // no empty state — see `Positioning`
    pillars: true, // the three pillar names are hardcoded, so it always renders
    process,
    work,
    clients,
    press,
    people,
  })

  return (
    <>
      <Hero />
      <MovingBand />
      <Positioning tone={tone.positioning} />
      <Pillars tone={tone.pillars} />
      <Process tone={tone.process} />
      <Work tone={tone.work} />
      <Clients tone={tone.clients} />
      <Numbers />
      <Forbes tone={tone.press} />
      <People tone={tone.people} />
      <Contact tone="paper" />
    </>
  )
}
