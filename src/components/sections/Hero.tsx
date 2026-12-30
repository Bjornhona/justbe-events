import { getLocale, getTranslations } from 'next-intl/server'

import Button from '@/components/Button'
import Logo from '@/components/Logo'
import HeroMedia from '@/components/sections/HeroMedia'
import HeroOpening from '@/components/sections/HeroOpening'
import HeroPhoto from '@/components/sections/HeroPhoto'
import HeroText from '@/components/sections/HeroText'
import { CONTAINER } from '@/lib/container'
import { heroDim, heroState, type HeroDim } from '@/lib/hero'
import { imageSource, urlFor } from '@/sanity/lib/image'
import { pickLocaleOrNull, type Locale } from '@/sanity/lib/locale'
import { getSiteSettings } from '@/sanity/lib/queries'

/**
 * Server Component. The hero, in three states — see `heroState` in
 * `lib/hero.ts`, which is where the three are decided.
 *
 * ── TWO BANDS FOR FOOTAGE, A BACKDROP FOR A STILL ─────────────────────────
 * This file used to say "two bands, never a backdrop", and the reasoning was
 * sound for the case it was written about and wrong as a general rule. Type on
 * VIDEO is a contrast problem that cannot be solved once: the frame changes
 * twenty-four times a second, a scrim heavy enough for the brightest frame
 * dims every other one, and there is no setting that is right for footage
 * nobody has watched yet. So `bands` keeps the media and the type apart: the
 * band keeps its own 70svh, the type keeps the paper ground it was designed
 * on, and neither compromises for the other.
 *
 * A STILL is the opposite case, and it is worth being precise about why. The
 * frame is fixed, it is chosen in the Studio by someone who can see it, and
 * the scrim is therefore tuned against a known image rather than against a
 * distribution of unknown ones. The contrast problem CAN be solved once here,
 * because "once" is all there is. So `overlay` puts the type on the photograph
 * and takes responsibility for legibility with one measured layer and two type
 * colours of its own — see the scrim below.
 *
 * With no media the text band is the whole hero and the section is exactly what
 * it was before any of this: one screen, `min-h-svh`, the stack centred in it.
 * That state gets the dot, and so does `overlay` — see `DOT_CLASS` in
 * `HeroText`. `bands` is the one that does not: with footage above the type
 * there is already something to look at.
 *
 * ── WHERE THE THREE TEXTS COME FROM ───────────────────────────────────────
 * N3b gave the hero its own fields — `heroLabel`, `heroHeadline`, `heroIntro` —
 * and each one falls back rather than failing:
 *
 *   label      `heroLabel`, or nothing at all. It is the one block the design
 *              can simply do without.
 *   headline   `heroHeadline`, or the catalogue.
 *   intro      `heroIntro`, or the catalogue.
 *
 * There used to be a middle link in each of the bottom two chains — the Claim
 * (`tagline`) and the old lead (`heroLead`), which were the published hero
 * before this design replaced it. They were kept while both versions ran off
 * one dataset, so that adding the new fields could not blank the live page.
 * The branch is merged, the new fields are filled, and the three old fields are
 * gone from the schema; what is left is a Studio field and the catalogue behind
 * it.
 *
 * ── ONE GRAMMAR, AND A CATALOGUE THAT IS TAUGHT IT ────────────────────────
 * All three Studio fields carry asterisks, which `lib/accent.tsx` turns into
 * the mark. In the HEADLINE that mark does double duty: it is also where the
 * line breaks, because N3b's headline is three written lines and the marked one
 * is the middle, indented, teal. See `headlineLines` in `HeroText`.
 *
 * Which leaves the catalogue string, whose mark is an `<accent>` TAG — a
 * Sanity `string` cannot hold markup, so the two spellings have always existed
 * side by side, one rendered with `t.rich` and one with `withAccent`. That no
 * longer works here: `t.rich` returns a tree, and a tree cannot be cut into
 * lines without being walked back apart. So the tag is rewritten into the
 * asterisk it means, `t.raw` reads the message without trying to parse the tag
 * first, and from there one grammar reaches `HeroText`. The words are
 * untouched; only the mark changes spelling.
 *
 * This file keeps the copy, the CTA's destination and the section box. The
 * blocks, their classes and their order live in `HeroText`, which has to own
 * them: it animates each one in sequence, and the sequence is the composition.
 *
 * `min-h-svh` rather than `min-h-screen`: on mobile Safari `100vh` includes the
 * retracting URL bar, which pushes the scroll cue below the fold on load.
 */

/**
 * The three steps of "Oscurecer la foto", as whole class names.
 *
 * Tailwind scans the source as TEXT: a class built at runtime out of a prefix
 * and a value is a class that was never generated, and the layer would paint
 * nothing at all. Spelling the three out is also the shortest answer to "what
 * are the three steps" for anyone reading this file. `heroDim` in `lib/hero.ts`
 * guarantees the key exists.
 */
const DIM_CLASS: Record<HeroDim, string> = {
  normal: 'bg-hero-scrim/50',
  mas: 'bg-hero-scrim/60',
  mucho: 'bg-hero-scrim/70',
}

export default async function Hero() {
  const [t, requestedLocale, settings] = await Promise.all([
    getTranslations('Hero'),
    getLocale(),
    getSiteSettings(),
  ])

  // Narrowed rather than cast, as in `Pillars`: `getLocale()` is typed as a
  // bare string, and anything unexpected falls back to Spanish — the same rule
  // `pickLocale` applies to the fields themselves.
  const locale: Locale = requestedLocale === 'en' ? 'en' : 'es'

  // The three hero texts, each through its own chain of fallbacks — see the
  // note above. `t.raw` rather than `t` on the catalogue headline: the message
  // contains an `<accent>` tag, and `t` would demand a renderer for it. Raw
  // hands back the string, and the tag becomes the asterisk it has always meant.
  const label = pickLocaleOrNull(settings?.heroLabel, locale)
  const headline =
    pickLocaleOrNull(settings?.heroHeadline, locale) ??
    String(t.raw('tagline')).replace(/<\/?accent>/g, '*')
  const intro = pickLocaleOrNull(settings?.heroIntro, locale) ?? t('lead')

  // `fit('max')` rather than a crop: the band is `object-cover`, so the framing
  // is CSS's job and the hotspot's, and cropping server-side as well would mean
  // cropping twice. 2400 covers a 2x wide desktop; Next picks down from it.
  const image = imageSource(settings?.heroImage)
  const imageSrc = image
    ? urlFor(image).width(2400).fit('max').auto('format').url()
    : null
  const videoSrc = settings?.heroVideoUrl ?? null
  const state = heroState(settings)
  const overlay = state === 'overlay'
  const dim = heroDim(settings)

  return (
    <>
      {/* THE OPENING, AND WHY IT IS OUT HERE RATHER THAN IN THE SECTION.
          It is `position: fixed` and it has to paint over a `z-50` header, and
          the section below can give it neither: `overlay` makes the section
          `isolate`, which would trap its z-index, and the text box inside
          carries a `perspective`, which would make itself the containing block
          for anything fixed within it. A sibling of the section has the
          viewport and the root stacking context, which is what a curtain over
          the page needs. `HeroOpening` says the rest.

          The logo is passed in rather than imported there so its ~14KB of path
          data stays on the server's side of the boundary. */}
      <HeroOpening>
        <Logo variant="wordmark" className="text-ink h-auto w-56 sm:w-72" />
      </HeroOpening>

      <section
        // The hero takes part in the hairline between neighbouring sections, and
        // it is the one element where which side it is on depends on the state.
        // `bands` and `bare` are `bg-paper` — the page's own ground — so the
        // boundary below is two paper sections meeting and gets the rule:
        // against `MovingBand`, which is `bg-paper` too, or against
        // `Positioning` when the band is empty and the parity lands on `paper`.
        // `overlay` is a photograph running full bleed, which is a ground of its
        // own and needs no help being told apart from what follows. See the
        // `[data-ground]` rule in globals.css, and `Section`, which answers the
        // same question for the four tones.
        data-ground={overlay ? 'own' : 'page'}
        className={
          {
            // ── BANDS ──────────────────────────────────────────────────────────
            // The media band brings its own height and the text band its own
            // padding, so there is nothing left for `min-h-svh` to do: the two
            // together are already taller than the viewport, and forcing a
            // minimum on top of that would only centre the pair against empty
            // space on a very tall screen.
            //
            // The padding is the header. It is `position: fixed` and transparent
            // over the home page's hero (see `HeaderShell`), which is right over
            // paper and wrong over footage: the wordmark would disappear into a
            // dark frame. In THIS state the fix is to start the band below the
            // header rather than under it, because there is no scrim to make the
            // strip safe — nothing sits on the media. `overlay` can afford the
            // opposite answer precisely because it has one.
            bands: 'bg-paper relative pt-[var(--header-h)]',

            // ── OVERLAY ────────────────────────────────────────────────────────
            // One full-bleed band, and no top padding: the photograph runs under
            // the fixed header on purpose. That IS the full-bleed hero — an image
            // that stopped at 4.5rem would be a band with a paper strip above it,
            // which is the state above. The top gradient is what makes the strip
            // safe, and `Header` turns the wordmark to paper over it.
            //
            // `justify-end` anchors the stack to the foot of the band rather than
            // centring it: the type sits in the bottom gradient, where the scrim
            // is heaviest and the photograph has usually given up its subject.
            //
            // `isolate` creates the stacking context the `-z-10` layers below
            // live in, so the image and its scrim can go behind the type without
            // being able to slide behind the section itself — or in front of the
            // header, which is `z-50` in a different context.
            //
            // ── A PHOTOGRAPH DOES NOT INVERT ───────────────────────────────────
            // This state and its three scrim layers all paint `hero-scrim`, and
            // that token exists for one reason: what is being dimmed is a
            // photograph Barbara uploaded, which looks the same in both themes, so
            // the thing dimming it cannot be a role that flips. Point it at page
            // ground and the dark theme washes 85% of cream across the foot of her
            // image.
            //
            // It used to be spelled `ink-deep` with a `dark:jb-950` beside it on
            // every one of these four layers — eight utilities holding one colour
            // still against a token that moves. D1 replaced all four pairs with
            // the single value, and with that this file no longer carries a
            // `dark:` of its own. `globals.css` has the colour's argument; what
            // belongs here is the consequence.
            //
            // The type over it has to hold still with it, and that is why
            // `tone="paper"` below carries its own `dark:text-ink`: on a ground
            // that does not invert, the light colour is `paper` on the light theme
            // and `ink` on the dark one. That `dark:` is NOT the one that was
            // removed and must not be tidied away with it. `HeaderShell` makes the
            // same move for the same reason — its wordmark sits on scrim layer 2.
            //
            // The flat `bg-hero-scrim` here is only ever seen while the image
            // loads, and it is the image's backing, so it is the same colour as
            // the layers over it by the same argument.
            overlay:
              'bg-hero-scrim relative isolate flex min-h-svh flex-col justify-end overflow-hidden',

            // ── BARE ───────────────────────────────────────────────────────────
            bare: 'bg-paper relative flex min-h-svh flex-col justify-center',
          }[state]
        }
      >
        {state === 'bands' && (
          <HeroMedia videoSrc={videoSrc} imageSrc={imageSrc} />
        )}

        {overlay && imageSrc && (
          <>
            {/* ── THE LAYER ORDER ──────────────────────────────────────────────
                Bottom to top: photograph → scrim → type. The photograph is its
                own component because it is scroll-linked — it zooms and lags as
                the hero leaves — and the scrim is NOT: it is pinned to the
                section, so the dark the type is read through is the same at every
                moment of the parallax, whatever the image underneath is doing.
                See `HeroPhoto`.

                NOTHING GOES BETWEEN THE PHOTOGRAPH AND THE SCRIM. An earlier
                draft of `docs/nocturne.md` asked for a sliding phrase here, and
                this comment reserved the place for it. N3 takes the phrase out of
                the hero instead — there was never any code to remove, only this
                reservation — and B1 gives it a band of its own below the hero.
                The layer order is photograph, scrim, type, and there is no
                fourth. */}
            <HeroPhoto src={imageSrc} />

            {/* ── THE SCRIM ────────────────────────────────────────────────────
                One flat layer over the whole photograph, and nothing else. It is
                `pointer-events-none` and sits at `-z-10` with the image: it comes
                after it in the DOM, so it paints over it, and the type — which is
                positioned and later still — paints over that.

                ── ONE LAYER, AND THE THREE IT REPLACES ─────────────────────────
                C1 and the first two drafts of D1 had four darks here: a wash, a
                foot gradient running 85% → 65% → 0 up the frame, a 60% head
                gradient and the image's backing. They compound — at the foot the
                wash and the gradient together resolved to 91% — and what came out
                was a photograph you could no longer see. Each layer had been
                answering a real measurement: every time a figure came up short
                the nearest gradient was raised, and nothing ever came back down.

                D1 takes the other side of the trade. The photograph gets ONE
                even alpha, chosen for the image rather than for any line of type,
                and the contrast that used to be bought with gradients is bought
                with the TEXT COLOUR instead — see `--color-hero-accent` and
                `--color-hero-label` in `globals.css`, which are the two tints
                this hero is allowed and the whole reason the gradients could go.

                That leaves one number to get right per photograph instead of
                four, and it is Barbara's: "Oscurecer la foto" in the Studio, 50%
                / 60% / 70%. See `heroDim` in `lib/hero.ts`.

                ── WHY THE ALPHA IS A MAP AND NOT A TEMPLATE STRING ─────────────
                A class assembled as `bg-hero-scrim/` plus the value compiles and
                then paints nothing: Tailwind reads the source as text, so a class
                put together at runtime is a class that was never generated. The
                three are written out in `DIM_CLASS`, which is also where a reader
                finds what the three steps are.

                ── WHAT IT MEASURES ─────────────────────────────────────────────
                Worst (lightest) pixel under a glyph, each block against its own
                colour, read by taking two screenshots of the same frame — one
                with the type, one with every glyph painted transparent — so the
                ground is the real thing rather than a model of it. The lower of
                the two themes is the one shown; the photograph and the scrim do
                not invert, so the only thing a theme changes is the headline and
                the intro, which are `text-paper` on light and `text-ink` on dark.

                NORMAL (50%), on the photograph currently in the Studio:

                  width   headline   label   intro   menu
                  1440      3.09      3.45*   4.77    8.20
                  1024      3.23      3.45*   4.21*   6.53
                   375      5.02      7.41    6.64    6.59
                  bar       3.00      4.50    4.50    4.50

                MÁS (60%), same photograph — every cell clears:

                  width   headline   label   intro   menu
                  1440      4.10      4.78    6.07    9.74
                  1024      4.25      4.78    5.50    8.14
                   375      6.57      9.01    7.82    8.20

                MUCHO (70%), on a PURE WHITE frame — the worst photograph that
                can be uploaded, and the case this step exists for. The ground is
                flat, so the three widths measure the same to two decimals:

                  headline 4.21   label 6.34   intro 5.11   menu 6.31

                At 60% on that white frame nothing clears (2.88 / 4.33 / 3.61 /
                4.31), which is what makes Mucho the step that has to exist.

                ── THE TWO STARS, AND WHY THEY ARE NOT A BUG ───────────────────
                At NORMAL on this photograph the 11px label misses the bar at
                1440 and 1024 — 3.45:1 against 4.5 — and the intro misses it at
                1024 on the dark theme, 4.21:1. Both are the same bright patch:
                the lit doorway in the middle of the frame, which the desktop
                crop puts directly behind the left of the label. On a phone the
                crop is tighter and both pass with room (7.41 and 6.64).

                It is not reachable by colour. The ground there reads 0.204 in
                relative luminance, so 4.5:1 would need type at 1.095 — brighter
                than white, which is 1.0. The only instruments left are a darker
                photograph, which D1 rules out, and the Studio field, which is
                exactly what it is for: at MÁS the same two cells read 4.78 and
                5.50. If this photograph stays, "Más" is the setting for it. */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 -z-10 ${DIM_CLASS[dim]}`}
            />
          </>
        )}

        {/* ── BARE: the padding is the composition ────────────────────────────
            A full-height hero takes its space from the viewport, not from a
            padding multiplier: `min-h-svh` above is the measurement, and this
            padding only has to keep the type off the header and off the bottom
            edge on a short screen.

            15vh, not the 18vh of the standard `Section.tsx` rhythm. That was
            measured against a stack with an eyebrow in it — 52px that filled a
            1440x800 laptop, where 18vh put the CTA 8px below the fold and the
            scroll cue 12px. The eyebrow is gone, so the 3vh is no longer load
            bearing and 18vh would now fit. It stays at 15vh because the hero
            reads better with the headline a little higher than the page's
            standard rhythm would put it, not because it has to.

            ── BANDS: the padding is a join ─────────────────────────────────────
            A viewport-derived gap is the wrong instrument here, and it is what
            made the hero read as three stacked blocks rather than one. 15vh is
            135px on a 900px-tall laptop and 216px on a 1440px-tall monitor,
            while the headline it separates from the photograph is pinned at
            120px from 1333px of width upward — so the taller the screen, the
            further the type drifted from the image, for a reason connected to
            neither.

            `pt-[var(--text-hero)]` ties the gap to the type instead: one em of
            the display step, which at a line height of 1.02 is one line of the
            headline to within 2%. It tracks the clamp down to 52px on a phone
            and up to 120px on a desktop, and it cannot drift from the headline
            because it IS the headline's size. Do not re-spell it as a literal
            clamp — the point is that there is one number and the type owns it.

            The bottom is a flat `pb-20`. With media there is no `min-h-svh` to
            fill (see the section classes above) and no scroll cue to keep clear,
            so nothing below the CTA is load bearing: the hero ends, and the next
            section's own top padding — 18vh, from `Section` — is the space
            between the two. 135px here was the hero holding open a gap the page
            already had.

            ── OVERLAY: the padding only has to clear two edges ─────────────────
            The section is `justify-end`, so the stack's position comes from the
            flex container and not from here. `pb-20` matches `bands` — the type
            ends the same distance from the foot of the hero in both. The top
            padding is the header: the IMAGE runs under it by design, the TYPE
            must not, and on a short landscape phone the bottom-anchored stack
            can reach that high. */}
        <div
          className={[
            // `relative` is load bearing in `overlay` and inert elsewhere: it
            // puts this box in the stacking context so it paints over the
            // `-z-10` image and scrim. Static, it would go behind them.
            //
            // ── THE PERSPECTIVE THE CURSOR TILT IS READ THROUGH ───────────────
            // `docs/nocturne.md` gives it to the hero, and this is the hero box
            // it belongs on: the viewer's eye is put 1200px in front of the
            // CENTRE OF THE TYPE, which is what the tilt is turning. On the
            // <section> it would be the centre of a full-bleed band instead, and
            // in `overlay` the stack is anchored to the foot of that band — a
            // vanishing point that far above the type turns a 3.5° lean into a
            // shear.
            //
            // It is on the parent rather than written as `transformPerspective`
            // on the tilt itself so that the perspective is a property of the
            // hero and the rotation is a property of the wrapper — see
            // `HeroText`, which owns the tilt. Harmless in the two states that
            // never tilt: perspective does nothing to an untransformed subtree,
            // and the lines' own 2D transforms sit at z=0, where the projection
            // is the identity.
            `${CONTAINER} relative [perspective:1200px]`,
            {
              bands: 'pt-[var(--text-hero)] pb-20',
              overlay: 'pt-[var(--header-h)] pb-20',
              bare: 'py-[clamp(7rem,15vh,14rem)]',
            }[state],
          ].join(' ')}
        >
          <HeroText
            label={label}
            headline={headline}
            intro={intro}
            // Paper type over the photograph; ink on paper in the other two.
            // `HeroText` derives the accent's ground from this rather than
            // taking a second prop that would have to agree with it.
            tone={overlay ? 'paper' : 'ink'}
            // The dot belongs to every state that is not `bands` — see the file
            // comment above.
            showDot={state !== 'bands'}
            cta={
              // ── THE ONE FILLED BUTTON ON THE PAGE, AND NOW A SHARED ONE ─────
              // It used to be a text link with a wiping underline, which is the
              // right affordance for an inline link and the wrong one for the
              // page's primary action: on the photograph it was a word in paper
              // type among four other blocks of paper type, and the thing you
              // were meant to press was the only thing with no edge.
              //
              // The surface, the type, the hover sweep, the press and the focus
              // ring all live in `components/Button.tsx` now — this and the
              // contact form's submit are the same component, so the two can no
              // longer drift. `Button` has no `'use client'`, which is what lets
              // this stay an async Server Component.
              //
              // `onImage` is the only thing the hero still has to say, and it
              // says it about the GROUND rather than the button: the focus ring
              // is drawn outside the fill, and in this one state that ground is a
              // photograph rather than paper. See `Button`.
              <Button
                href={{ pathname: '/', hash: 'section-contact' }}
                onImage={overlay}
              >
                {t('cta')}
              </Button>
            }
          />
        </div>

        {/* Decorative, so it is not announced and carries no string to translate.
            Hidden outright under reduced motion — a static line at the foot of
            the hero would read as a stray rule rather than an invitation.

            Only in `bare`, and for a different reason in each of the other two.
            In `bands` it is positioned against the section, so the cue would land
            at the foot of a hero taller than the screen — an invitation nobody
            can see, pointing at something they have already scrolled past. In
            `overlay` the foot of the section is exactly where the type now is:
            the stack is anchored there, and `bottom-10` would put a bouncing
            rule through the CTA. It is also `bg-ink-muted/40`, which is a paper
            colour and would be invisible on the photograph anyway. */}
        {state === 'bare' && (
          <span
            aria-hidden="true"
            className="bg-ink-muted/40 pointer-events-none absolute inset-x-0 bottom-10 mx-auto h-10 w-px animate-bounce motion-reduce:hidden"
          />
        )}
      </section>
    </>
  )
}
