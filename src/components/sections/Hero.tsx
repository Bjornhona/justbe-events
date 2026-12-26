import Image from 'next/image'
import { getLocale, getTranslations } from 'next-intl/server'
import type { ReactNode } from 'react'

import { Link } from '@/i18n/routing'
import HeroMedia from '@/components/sections/HeroMedia'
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
 * ── WHERE THE HEADLINE COMES FROM ─────────────────────────────────────────
 * `siteSettings.tagline` — the "Claim" field in the Studio — when it has text,
 * and the `Hero.tagline` catalogue string when it does not. The catalogue is
 * the fallback, not the source: editing the claim in the Studio is what changes
 * the headline.
 *
 * Both paths can carry the accent, by different means. The catalogue string
 * marks its word with an `<accent>` tag and `t.rich` turns it into the span;
 * a Studio string wraps the word in asterisks and `withAccent` below turns it
 * into the same span. One word, one colour, two spellings — because a `string`
 * field in Sanity cannot hold markup, and the Studio is not the place to teach
 * anyone a tag.
 *
 * Which word it is matters, which is why neither spelling is a split on a word
 * index: it is "just" in English and "solo" in Spanish, mid-sentence in both.
 * The marker travels with the sentence, and nothing here needs to know where it
 * landed. The line-by-line reveal in `HeroText` takes the headline apart and
 * puts it back together around that span wherever it ended up.
 *
 * This file keeps the copy, the CTA's destination and the section box. The four
 * text blocks and their classes live in `HeroText`, which has to own them: it
 * animates each one, and the lead and the CTA cannot be timed until the browser
 * has told it how many lines the headline rags to.
 *
 * `min-h-svh` rather than `min-h-screen`: on mobile Safari `100vh` includes the
 * retracting URL bar, which pushes the scroll cue below the fold on load.
 */

/**
 * One asterisk-wrapped word, as the accent span.
 *
 * `*imposible*` → the same `text-jb-500` span the `<accent>` tag produces in
 * the catalogue, so the two sources render identically and there is only one
 * accent colour in the codebase.
 *
 * Deliberately not Markdown and deliberately not a parser. `split` on a
 * capturing group hands back alternating plain and marked runs — even indices
 * outside the asterisks, odd indices inside them — which is the entire grammar:
 * no nesting, no escaping, no other syntax. A string with no asterisks comes
 * back as a single run and is returned as the plain string it was, so the
 * common case does not allocate an array of spans or change a single byte of
 * what `HeroText` receives. An unclosed asterisk matches nothing and renders as
 * itself, which is the honest failure: a stray `*` on the page is a typo
 * somebody can see and fix, where silently eating it is not.
 *
 * `[^*]+` keeps a marked run free of asterisks, so the match cannot span from
 * one word's opening marker to the next word's. It can still hold a space —
 * `*dos palabras*` is two accented words — and the splitter handles that
 * exactly as it handles the two words of a translated `<accent>` tag.
 *
 * ── THE SPLITTER KEEPS THE MARKED WORD WHOLE ──────────────────────────────
 * This is not an accident, and it is worth knowing where it is enforced. The
 * accent is its own `Segment`, so `toWords` in `lib/lines.ts` emits it as one
 * word and the probe lays it out in one box. A word only breaks if the browser
 * breaks inside it, and `measureLines` refuses to return a measurement where
 * any word produced two client rects — the heading fades in whole instead of
 * rebuilding a line that would be clipped. The punctuation case is covered by
 * the same machinery: `aunque parezca *imposible*,` leaves the comma as a
 * separate run with no whitespace before it, and two adjacent inline boxes with
 * nothing between them give the browser no break opportunity at all.
 */
function withAccent(claim: string): ReactNode {
  const runs = claim.split(/\*([^*]+)\*/)
  if (runs.length === 1) return claim

  return runs.map((run, index) =>
    index % 2 === 1 ? (
      <span key={index} className="text-jb-500">
        {run}
      </span>
    ) : (
      run
    ),
  )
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

  const claim = pickLocaleOrNull(settings?.tagline, locale)
  const lead = pickLocaleOrNull(settings?.heroLead, locale)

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
    <section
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
          {/* `fill` + `object-cover`, so the framing is CSS's and the
              hotspot's. `priority`: in this state the photograph is the page's
              LCP element by a wide margin. */}
          <Image
            src={imageSrc}
            alt=""
            fill
            priority
            sizes="100vw"
            className="-z-10 object-cover"
          />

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

          {/* 2. THE HEAD, where the header is. ink-deep at 45% falling to
                 nothing by 160px — a little past the 72px header, so the strip
                 is covered and the gradient's own edge is not visible as a
                 line. This is the layer that buys the no-top-padding decision
                 above; remove it and the wordmark is on bare photograph. */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10 bg-linear-to-b from-ink-deep/45 from-0% to-transparent to-[160px] dark:from-jb-950/45"
          />

          {/* 3. THE WASH. A flat 10% over everything, which the two gradients
                 cannot do: they are strongest at the edges and weakest in the
                 middle, so a specular highlight halfway up — a lamp, a window,
                 a white tablecloth — sits exactly where neither reaches and
                 punches through the type. 10% is below the threshold where the
                 photograph reads as dimmed. */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10 bg-ink-deep/10 dark:bg-jb-950/10"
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
          'relative mx-auto w-full max-w-6xl px-4 sm:px-6',
          {
            bands: 'pt-[var(--text-hero)] pb-20',
            overlay: 'pt-[var(--header-h)] pb-20',
            bare: 'py-[clamp(7rem,15vh,14rem)]',
          }[state],
        ].join(' ')}
      >
        <HeroText
          tagline={
            claim
              ? withAccent(claim)
              : t.rich('tagline', {
                  accent: (chunks) => (
                    <span className="text-jb-500">{chunks}</span>
                  ),
                })
          }
          lead={lead ?? t('lead')}
          // Paper type over the photograph; ink on paper in the other two. The
          // accent word keeps `text-jb-500` in both — it is 6.06:1 on ink-deep
          // (see `Section`) and it is the brand colour, so it does not invert.
          tone={overlay ? 'paper' : 'ink'}
          // The dot belongs to every state that is not `bands` — see the file
          // comment above.
          showDot={state !== 'bands'}
          cta={
            // ── THE ONE FILLED BUTTON ON THE PAGE ───────────────────────────
            // It used to be a text link with a wiping underline, which is the
            // right affordance for an inline link and the wrong one for the
            // page's primary action: on the photograph it was a word in paper
            // type among four other blocks of paper type, and the thing you
            // were meant to press was the only thing with no edge.
            //
            // A FILLED surface rather than an outlined one, and exactly one of
            // them — see `--color-on-brand` in `globals.css`. The underline
            // wipe is gone with it: the hover state is now the surface, and a
            // second moving part under a filled button reads as two controls.
            //
            // ── IT IS THE SAME BUTTON IN ALL THREE STATES AND BOTH THEMES ───
            // The old link had to be coloured per ground — jb-700 on paper,
            // paper over the photograph — because type IS the control when
            // there is no surface. A filled button carries its own ground, so
            // `bg-jb-500` / `text-on-brand` holds everywhere and neither value
            // inverts. Only the focus ring still has to know where it is: it is
            // drawn on the GROUND, outside the button, and that ground is paper
            // in two states and a photograph in the third.
            //
            // `min-h-11` is 44px, the pointer-target floor, and it is a floor
            // rather than the height: `text-body` plus `py-3` already measures
            // 51px, so the only thing this catches is a translation or a type
            // step that shrinks the label. `inline-flex` is what lets it apply
            // at all — `min-height` on an inline box does nothing.
            <Link
              href={{ pathname: '/', hash: 'section-contact' }}
              // The page's primary action. `"brand"` rather than `""` because
              // this button is FILLED with jb-500: the cursor ring's default
              // teal would be invisible on it, so it switches to the same
              // `--color-on-brand` near-black the label already uses. See
              // `CursorDot`.
              data-cursor="brand"
              className={[
                'bg-jb-500 text-on-brand text-body inline-flex min-h-11 items-center justify-center rounded-sm px-8 py-3 font-semibold tracking-wide',
                // HOVER. One step up the ramp, not down: the type on it is
                // near-black, so lightening the surface raises the contrast
                // (6.88:1 → 8.01:1) where darkening would cut it. jb-400 is a
                // value in both themes, so unlike `ContactForm`'s submit — which
                // sits on jb-700 and therefore needs a `dark:hover:` — this is
                // one rule for both.
                'transition-[background-color] hover:bg-jb-400 motion-reduce:transition-none',
                // FOCUS. 2px at a 2px offset, so the ring is separated from the
                // fill by a strip of the ground rather than sitting on the
                // brand colour, where a teal ring would be invisible.
                //
                // Note the transition above is `background-color` and NOT the
                // `transition-colors` the rest of the site writes. In Tailwind
                // v4 that shorthand includes `outline-color`, and the outline
                // is `currentColor` until `:focus-visible` matches — so the
                // ring did not appear, it faded in from the near-black label
                // colour over 150ms. Measured mid-transition at #3d403f. A
                // focus indicator has to be there the instant focus is, and
                // the background is the only colour this button animates.
                'focus-visible:outline-2 focus-visible:outline-offset-2',
                // And the ring's colour is the one thing that still branches on
                // the ground, for the reason the scrim comments give: over the
                // photograph the ring has to be light, and the scrim does not
                // invert, so the light colour is `paper` on the light theme and
                // `ink` on the dark one — the same pair `tone="paper"` uses.
                //
                // ── NOT `outline-jb-700`, WHICH IS THE SITE'S FOCUS COLOUR ───
                // Every other control writes that, and every other control is
                // neutral. This one is filled with the brand step, and under
                // `.dark` jb-700 maps ONTO jb-500 — so the ring came out the
                // same teal as the button, separated from it by 2px of ground.
                // It cleared 1.4.11 against that ground and still read as a
                // decorative double border rather than as focus. The ink role
                // has no such collision and is the stronger ring in both
                // themes: ~13:1 on light paper, 14.12:1 on dark.
                overlay
                  ? 'focus-visible:outline-paper dark:focus-visible:outline-ink'
                  : 'focus-visible:outline-ink',
              ].join(' ')}
            >
              {t('cta')}
            </Link>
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
  )
}
