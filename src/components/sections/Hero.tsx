import { getLocale, getTranslations } from 'next-intl/server'

import Button from '@/components/Button'
import Logo from '@/components/Logo'
import HeroMedia from '@/components/sections/HeroMedia'
import HeroOpening from '@/components/sections/HeroOpening'
import HeroPhoto from '@/components/sections/HeroPhoto'
import HeroText from '@/components/sections/HeroText'
import { heroState } from '@/lib/hero'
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
 * and takes responsibility for legibility with three measured layers — see the
 * scrim below.
 *
 * With no media the text band is the whole hero and the section is exactly what
 * it was before any of this: one screen, `min-h-svh`, the stack centred in it.
 * That state gets the dot, and so does `overlay` — see `DOT_CLASS` in
 * `HeroText`. `bands` is the one that does not: with footage above the type
 * there is already something to look at.
 *
 * ── WHERE THE THREE TEXTS COME FROM ───────────────────────────────────────
 * N3b gave the hero its own fields — `heroLabel`, `heroHeadline`, `heroIntro` —
 * and each one falls back rather than failing, so the published site did not
 * change the day they were added:
 *
 *   label      `heroLabel`, or nothing at all. It is the one block the design
 *              can simply do without.
 *   headline   `heroHeadline`, or the Claim (`tagline`), or the catalogue.
 *   intro      `heroIntro`, or `heroLead`, or the catalogue.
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
    pickLocaleOrNull(settings?.tagline, locale) ??
    String(t.raw('tagline')).replace(/<\/?accent>/g, '*')
  const intro =
    pickLocaleOrNull(settings?.heroIntro, locale) ??
    pickLocaleOrNull(settings?.heroLead, locale) ??
    t('lead')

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
        // `bands` and `bare` are `bg-paper` — the page's own ground — so if
        // `Philosophy` is empty and `Positioning` comes out `paper`, that
        // boundary is two paper sections meeting and gets the rule. `overlay` is
        // a photograph running full bleed, which is a ground of its own and needs
        // no help being told apart from what follows. See the `[data-ground]`
        // rule in globals.css, and `Section`, which answers the same question for
        // the four tones.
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
            // This state and its three scrim layers are the one place on the site
            // that carries a `dark:`, and the reason is worth stating once for
            // all four of them.
            //
            // Everywhere else, `ink-deep` is page ground and inverting it is the
            // whole theme. Here it is not ground at all — it is a SCRIM, and what
            // it is dimming is a photograph Barbara uploaded, which looks the same
            // in both themes. Let it invert and the dark theme washes 70% of white
            // across the foot of her image. So the scrim reads `jb-950`: the one
            // step of the ramp dark enough to do the job, close enough to ink-deep
            // to be indistinguishable, and a value rather than a role, so it holds
            // still.
            //
            // The type over it has to hold still with it, and that is why
            // `tone="paper"` below carries its own `dark:text-ink`: on a ground
            // that does not invert, the light colour is `paper` on the light theme
            // and `ink` on the dark one. `HeaderShell` makes the same move for the
            // same reason — its wordmark sits on scrim layer 2.
            //
            // `bg-ink-deep` here is only ever seen while the image loads, but it
            // is the image's backing and follows the same rule.
            overlay:
              'bg-ink-deep relative isolate flex min-h-svh flex-col justify-end overflow-hidden dark:bg-jb-950',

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
                the hero leaves — and the scrim is NOT: these three layers are
                pinned to the section, so the strip they make safe for the header
                and for the headline stays safe whatever the image underneath is
                doing. See `HeroPhoto`.

                NOTHING GOES BETWEEN THE PHOTOGRAPH AND THE SCRIM. An earlier
                draft of `docs/nocturne.md` asked for a sliding phrase here, and
                this comment reserved the place for it. N3 takes the phrase out of
                the hero instead — there was never any code to remove, only this
                reservation — and B1 gives it a band of its own below the hero.
                The layer order is photograph, scrim, type, and there is no
                fourth. */}
            <HeroPhoto src={imageSrc} />

            {/* ── THE SCRIM ────────────────────────────────────────────────────
                Three layers, and each one answers a different failure. All are
                `pointer-events-none` and all sit at `-z-10` with the image: they
                come after it in the DOM, so they paint over it, and the type —
                which is positioned and later still — paints over them.

                Written as Tailwind gradient utilities rather than one arbitrary
                `bg-[linear-gradient(...)]` string: the stops are the thing most
                likely to be re-tuned against a new photograph, and `from-70%` is
                legible where a 180-character arbitrary value is not. */}

            {/* 1. THE FOOT, where the type is. Three stops rather than two, and
                   the middle one is the whole point of this layer.

                   It was a straight 70% → 0% over the bottom 60% of the band, and
                   that is a correct curve for the HEADLINE and a wrong one for
                   everything under it. The stack is `justify-end`, so the lead
                   and the CTA sit in the bottom ~10–40% of the band, and a linear
                   ramp is already halfway gone there: at 30% of the height the
                   old gradient resolved to 35%, which composites — with the 10%
                   wash below — to 2.36:1 for `text-paper` over a white frame. The
                   17px lead and the button label are the two things on the hero
                   that cannot spend that, and 375px is where it shows, because
                   the shorter the viewport the higher up the band that stack
                   reaches as a fraction of it.

                   So the curve is held open low rather than steepened everywhere:
                   85% at the foot, still 65% at 38%, and only then falling away.
                   Measured the same way — against a pure-white frame, with the
                   wash composited on top:

                     0%    9.59:1   the foot
                     38%   5.31:1   the lead and the button sit between these two
                     70%   0        transparent

                   Pure white is the worst frame there is and 4.5:1 is the bar for
                   the lead, so there is real margin on any photograph Barbara
                   would actually choose. The reach moves 60% → 70% rather than to
                   the full height, which keeps the original intent: the middle of
                   the photograph is still the photograph. */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 -z-10 bg-linear-to-t from-ink-deep/85 from-0% via-ink-deep/65 via-38% to-transparent to-70% dark:from-jb-950/85 dark:via-jb-950/65"
            />

            {/* 2. THE HEAD, where the header is. ink-deep at 60% falling to
                   nothing by 180px — a little past the 72px header, so the strip
                   is covered and the gradient's own edge is not visible as a
                   line. This is the layer that buys the no-top-padding decision
                   above; remove it and the wordmark is on bare photograph.

                   ── 45%/160px → 60%/180px, AND WHAT IT IS WORTH ───────────────
                   The menu labels are 12px uppercase tracked 0.18em
                   (`MENU_LABEL_CLASS`) — the smallest type on the page, and the
                   worst thing to leave sitting on the 4.5:1 bar. `nocturne.md`
                   asks for 6:1, having measured 4.86:1 on desktop and 4.95:1 on
                   mobile.

                   Two scrim layers reach the header: this one and the flat 10%
                   wash below. The labels sit at the header's vertical centre,
                   36px of its 72px, so the scrim they are read through is

                     α(36)     = top · (1 − 36 / reach)
                     effective = 1 − (1 − 0.10)(1 − α(36))

                   which goes 0.414 → 0.532 across this change.

                   MEASURED, on the photograph currently in the Studio, by
                   hiding the header and sampling the ground the labels sit on —
                   worst (lightest) pixel in the label band, against
                   `--color-paper`:

                     desktop   7.40:1  →  8.47:1
                     mobile   10.51:1  →  11.28:1

                   So the 4.86/4.95 figures in the plan do not reproduce against
                   this image — it is darker under the header than whatever was
                   measured — and the 6:1 was already being met. The change is
                   therefore headroom rather than a fix: it is what keeps a
                   LIGHTER photograph passing, which is the only version of this
                   that can regress without anyone noticing. The bound is still
                   not unconditional — against a pure-white frame the composite
                   goes 2.36:1 → 3.26:1 and fails either way — but a frame that
                   white under the header takes the wordmark with it and is not a
                   photograph anyone would choose here.

                   The reach moves with the alpha rather than the alpha alone:
                   60% falling over the original 160px would be a harder edge
                   than 180px leaves, and the edge is the thing this layer must
                   not show. 180px is still well inside the top gradient's old
                   brief — the middle of the photograph is untouched.

                   ── "ALSO WHILE THE PHOTO MOVES" ──────────────────────────────
                   The photograph zooms and lags (see `HeroPhoto`), so a different
                   part of it passes under the header as the hero leaves. This
                   layer does not move with it — it is pinned to the section — so
                   the argument above had to be re-measured when N3 took the
                   travel from 4% to 22% and the zoom from 1.15 to 1.22.

                   The window is bounded: the header turns to glass at
                   `window.scrollY > 80` (`HeaderShell`), and past that the labels
                   are read on paper at 75% over a blur rather than on the image
                   at all. MEASURED across that window, worst (lightest) pixel
                   inside each label's own box, against that label's own colour,
                   on the photograph currently in the Studio — scrollY 79, the
                   last frame before the glass:

                     light   1440  10.17    1024  7.12    375  9.61
                     dark    1440   8.72    1024  6.13    375  8.24

                   The worst label on the worst screen in the worst theme, at the
                   last frame before the glass, against the 4.5:1 C1 asks for and
                   the 6:1 N3 asked for. Those numbers are C1's: the wash below
                   went from 10% to 40% and took the labels up with the rest of
                   the hero, which is why they now clear both bars at every size
                   rather than scraping the second. At the old 10% the same
                   measurement over the two sizes taken then — 1440 and 375,
                   both themes — ran 6.09 to 9.71, with the dark theme the floor
                   in each pair.

                   What the parallax itself costs is small, and was measured by
                   pinning the photograph and re-reading the same band at the old
                   wash: 7.06 as built against 7.17 pinned, and 6.40 under the
                   gentler parallax this replaced — the longer lag holds the frame
                   back about as much as the deeper zoom magnifies it. */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 -z-10 bg-linear-to-b from-ink-deep/60 from-0% to-transparent to-[180px] dark:from-jb-950/60"
            />

            {/* 3. THE WASH. A flat alpha over everything, which the two
                   gradients cannot do: they are strongest at the edges and
                   weakest in the middle, so a specular highlight halfway up — a
                   lamp, a window, a white tablecloth — sits exactly where
                   neither reaches and punches through the type.

                   ── 10% → 40%, AND WHY IT IS THIS LAYER THAT GREW ────────────
                   10% was tuned when the type was two blocks at the foot of the
                   band, where the bottom gradient does the work and this layer
                   only had to catch highlights. N3b put a five-block
                   composition up the middle of the frame — an 11px label, a
                   three-line headline, a rule, an intro — and the middle of the
                   frame is exactly where neither gradient reaches. The type
                   moved into the gap this layer exists to cover, so this is the
                   layer that had to answer for it. Raising a GRADIENT instead
                   would have been the wrong instrument twice over: steep enough
                   to cover the label, it would have blacked out the foot of the
                   frame and still left the top of it untouched, where C1 asks
                   for the photograph to be darkened evenly.

                   ── WHERE 40 COMES FROM ─────────────────────────────────────
                   Measured in 5-point steps on the photograph currently in the
                   Studio, in both themes, at 375, 1024 and 1440, reading the
                   ground under the GLYPHS themselves — two screenshots of the
                   same band, one with the type and one without, so only pixels
                   a letter fully covers are counted. The binding number every
                   time is the label: 11px, so it carries the 4.5:1 bar, where
                   the headline at 92–104px carries 3:1.

                     wash   label, dark 1440   headline, dark 1440
                     10%          3.07                2.89
                     25%          3.77                3.59
                     35%          4.39                4.23
                     40%          4.73                4.63   ← the first pass
                     50%          5.47                5.43

                   So 40%, and not 45 or 50: C1 asks for the first step that
                   passes, so the frame stays as bright as it can. At 40% the
                   worst of the six screen-and-theme combinations is 4.73:1 for
                   the label and 4.63:1 for the headline, and the menu labels —
                   measured with the header hidden, worst pixel in each label's
                   own box — are 7.35:1 at rest and 6.13:1 at the last frame
                   before the header turns to glass. */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 -z-10 bg-ink-deep/40 dark:bg-jb-950/40"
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
            'relative mx-auto w-full max-w-6xl px-4 [perspective:1200px] sm:px-6',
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
