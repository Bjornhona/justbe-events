import { getLocale } from 'next-intl/server'
import { Fragment } from 'react'

import Marquee from '@/components/Marquee'
import { withAccent } from '@/lib/accent'
import { pickLocaleOrNull, type Locale } from '@/sanity/lib/locale'
import { getSiteSettings } from '@/sanity/lib/queries'

/**
 * Server Component. The band directly under the hero: a list of words crossing
 * the page from right to left in display italic, with a teal star between them.
 * B1 — it replaces the centred phrase on a dark band that used to stand here,
 * in the same place, and that component is gone rather than kept beside it.
 *
 * ── IT IS ON THE PAGE GROUND, AND THAT IS THE CHANGE ──────────────────────
 * The old band interrupted the page with a ground of its own. This one does not
 * interrupt: it is `bg-paper` edge to edge, so the movement is the whole of the
 * effect and there is no second idea competing with it. `Numbers` is now the
 * page's only `tone="dark"` section, and the interruption is its alone.
 *
 * `data-ground="page"` follows from that rather than being a decision of its
 * own — the band is painted on the page's own ground, so it answers the
 * question the hairline rule asks with the truth. The rule BELOW the band,
 * which the step asks for, is that rule: `Positioning` always renders and is
 * always `paper` or `alt`, so two `page` grounds always meet there and the
 * hairline is always drawn. Writing a `border-b` here instead would draw a
 * second line on top of it. See the `[data-ground]` rule in `globals.css`.
 *
 * Above the band the same rule applies and the answer varies, correctly: an
 * `overlay` hero is a photograph and brings its own ground, so no line; a
 * `bare` or `bands` hero is `bg-paper`, which is the same paper this band is
 * on, and that boundary does want marking.
 *
 * ── NOT `Section` ─────────────────────────────────────────────────────────
 * `Section` is the page's rhythm — a centred `max-w-6xl` column with a tall
 * clamp of air above and below it — and this band is neither of those things.
 * It is full-bleed by definition (type has to enter and leave at the viewport
 * edges) and a fixed height rather than a padded one. The hero is the other
 * element that writes its own `<section>` for the same reason.
 *
 * No `id` and no menu entry, as the band it replaces had neither: it is one
 * phrase with no title and nothing to navigate to.
 *
 * ── THE HEIGHT AND THE TYPE MOVE TOGETHER ─────────────────────────────────
 * 110px tall with 40px type on a phone, 200px with 80px on a desktop, and the
 * two clamps are written so they reach their ceilings at the same width
 * (14vw and 5.6vw both land at 1429px). Between the ends the type is a constant
 * 0.4 of the band's height, so the proportion a reader sees is the same at
 * every width instead of two steps that cross at a breakpoint.
 *
 * `leading-none` centres the line in that box; the clearance around it is what
 * keeps a Didone italic's descenders off the clip. At the floor it is 35px of
 * slack above and below a 40px line, which is far more than any glyph needs.
 *
 * ── ONE PARAGRAPH FOR SCREEN READERS, THE STRIP FOR EVERYONE ELSE ─────────
 * `Marquee` is `aria-hidden` in full, so the words are announced once, from the
 * `sr-only` paragraph — and from the SOURCE text rather than from the items cut
 * out of it, punctuation included, because the commas are the pauses and a
 * sentence read aloud wants its full stops. The asterisks come out: they are a
 * mark for the eye and "asterisk Infinitas asterisk" is not what anybody wrote.
 */

/** A list of words, as the Studio takes it: `Imaginar, construir, vivir`. */
const COMMA = /,/

/** Prose, as a sentence ends: a full stop and then a space. */
const SENTENCE = /(?<=[.!?…])\s+/

/**
 * The band's items, cut out of one field.
 *
 * TWO BOUNDARIES, BECAUSE THERE ARE TWO KINDS OF SOURCE. "Palabras en
 * movimiento" is a list and is split on its commas — that is the whole of what
 * the field asks of whoever fills it in, and it is why the Studio description
 * is one sentence long. `philosophy`, the fallback, is prose written for a
 * different band entirely, so it is split where its sentences end; dropping it
 * on the comma boundary would put a full stop in the middle of a phrase on a
 * 200px strip.
 *
 * `SENTENCE` matches punctuation followed by WHITESPACE, which is what keeps a
 * full stop inside a marked run (`*no tienen límites.*`) from reading as the end
 * of a sentence: the character after it is an asterisk, not a space.
 *
 * Either way only the FULL STOP is dropped from the end of an item. A question
 * or an exclamation is part of what the words say, so it stays — what is being
 * removed is the punctuation that exists only to end a sentence, and on a strip
 * where a star already does that job it is a mark with nothing left to mark.
 */
function toItems(text: string, boundary: RegExp): string[] {
  return text
    .split(boundary)
    .map((item) => item.trim().replace(/[.…]+$/, '').trim())
    .filter((item) => item !== '')
}

/**
 * The separator: a four-pointed star, drawn rather than typed. There is no
 * glyph for this shape in either of the site's two faces, and the nearest
 * characters (✦, ✧) are not in them at all — a browser would fall back to
 * whatever system font has one, which is a different drawing on every machine.
 *
 * Sized and spaced in `em`, so it tracks the type through both clamps instead
 * of needing a third one: 0.3em is 24px against the 80px ceiling and 12px
 * against the 40px floor.
 *
 * The margins are SYMMETRIC, and that is what makes the loop seamless. The
 * spacing lives here rather than as a flex `gap` on the strip because the gap
 * between the last star of one copy and the first phrase of the next is the
 * same gap as every other star's — so there is no wider seam to spot, and
 * `Marquee` needs to know nothing about spacing. See the note on the period
 * there.
 *
 * `jb-500` is the brand teal and the one step of the ramp that does not move
 * with the theme, so the star is the same colour in both — the hero's dot and
 * the cursor are the same value for the same reason. It is decorative and
 * inside an `aria-hidden` strip, so no contrast bar applies to it.
 */
function Star() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      focusable="false"
      className="text-jb-500 mx-[0.45em] h-[0.3em] w-[0.3em] shrink-0"
    >
      <path d="M12 0C12 6.627 6.627 12 0 12c6.627 0 12 5.373 12 12 0-6.627 5.373-12 12-12C17.373 12 12 6.627 12 0Z" />
    </svg>
  )
}

export default async function MovingBand() {
  const [requestedLocale, settings] = await Promise.all([
    getLocale(),
    getSiteSettings(),
  ])

  // Narrowed rather than cast — see `Pillars`.
  const locale: Locale = requestedLocale === 'en' ? 'en' : 'es'

  // ONE FIELD OR THE OTHER, NOT BOTH. `marqueePhrase` is the band's own field
  // and wins whenever it has anything in it. `philosophy` is read only when it
  // is empty, and it is a BORROWED text rather than a second half: it belongs
  // to the published site, where it is the dark band's phrase off this same
  // dataset, and it is here so the band is not blank on a branch whose words
  // nobody has written yet. That is also why it sits in "Web antigua" in the
  // Studio and not next to the field above it — see `siteSettings`.
  //
  // Reading both would make the band say the old site's line and the new words
  // one after the other, which is two voices on one strip.
  const words = pickLocaleOrNull(settings?.marqueePhrase, locale)
  const borrowed = words ? null : pickLocaleOrNull(settings?.philosophy, locale)
  const source = words ?? borrowed

  if (!source) return null

  const phrases = toItems(source, words ? COMMA : SENTENCE)

  if (phrases.length === 0) return null

  return (
    <section
      data-ground="page"
      className="bg-paper h-[clamp(6.875rem,14vw,12.5rem)]"
    >
      <p className="sr-only">{source.replace(/\*/g, '')}</p>

      <Marquee className="font-display text-ink/75 text-[clamp(2.5rem,5.6vw,5rem)] leading-none italic">
        {phrases.map((phrase, index) => (
          <Fragment key={index}>
            {/* `ground="page"` is the accent the rest of the page's own ground
                uses — jb-700, which resolves to jb-500 under `.dark`. Note that
                here the mark is the COLOUR and nothing else: the whole line is
                already in the display italic, so `withAccent`'s letterform
                change has nothing left to change. That is the one ground where
                the italic half of the mark is a no-op, and it is why the star
                is teal too — a reader who cannot separate the teal from the ink
                still sees the phrases separated. */}
            <span>{withAccent(phrase, 'page')}</span>
            <Star />
          </Fragment>
        ))}
      </Marquee>
    </section>
  )
}
