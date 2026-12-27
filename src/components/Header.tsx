import { getTranslations } from 'next-intl/server'
import Logo from '@/components/Logo'
import { Link } from '@/i18n/routing'
import { heroState } from '@/lib/hero'
import { hasProcess } from '@/components/sections/Process'
import { hasWork } from '@/components/sections/Work'
import { resolveTheme } from '@/lib/theme'
import { getSiteSettings } from '@/sanity/lib/queries'
import { HeaderShell } from './header/HeaderShell'
import { LocaleSwitcher } from './header/LocaleSwitcher'
import { MobileMenu } from './header/MobileMenu'
import { ThemeToggle } from './header/ThemeToggle'
import { MENU_LABEL_CLASS, SECTIONS, type SectionKey } from './header/sections'

/**
 * Server Component. The four client islands underneath it are the scroll
 * state, the mobile menu, the locale switcher and the theme toggle — everything
 * else, including every translated label, is rendered here and passed down as
 * children.
 *
 * The wordmark is plain text on purpose; swapping in the logo SVG later is a
 * change to this file only.
 */
export default async function Header() {
  const [t, tMenu, settings, process, work] = await Promise.all([
    getTranslations('Nav'),
    // The menu's labels, which are NOT the sections' titles — `Menu` is short
    // because the desktop row is 12px tracked capitals. See `header/sections.ts`,
    // which carries the argument for the two catalogues existing at all.
    getTranslations('Menu'),
    getSiteSettings(),
    // Both are free on the home page: each is the same deduped query its own
    // section issues, so this adds no round trip there. On the legal routes —
    // which share this layout and this header — `hasWork` is one extra request,
    // and it is the price of the links being honest everywhere. The menu points
    // home from those pages, so whether a section exists is just as much a
    // question there as it is here.
    hasProcess(),
    hasWork(),
  ])

  // Whether the home page's hero is the full-bleed `overlay` — in which case
  // the photograph runs under this header and the wordmark has to be paper.
  // The condition is NOT re-derived here: `heroState` owns it, so the header
  // and the hero cannot drift apart. See `lib/hero.ts`.
  //
  // The extra fetch is free. `getSiteSettings` is the same `client.fetch` with
  // the same options the hero issues, so Next dedupes the two within a request
  // — this does not cost a second round trip to Sanity.
  const overImage = heroState(settings) === 'overlay'

  // The toggle's starting state, which is Barbara's default. It is the same
  // value `[locale]/layout.tsx` renders as the class on <html>, read from the
  // same deduped fetch — a visitor's own choice is applied to both by the
  // no-flash script and then by the toggle itself. See `lib/theme.ts`.
  const defaultTheme = resolveTheme(settings?.defaultTheme)

  /**
   * Which of the five sections will be in the page at all.
   *
   * Written out in full rather than as a list of the conditional ones, so the
   * three that always render say so and the claim can be checked against the
   * section: `Positioning` has a catalogue fallback and no empty state,
   * `Pillars`' three names are hardcoded, and `Contact` is a form. The two that
   * move are asked with the sections' own predicates — the same question each
   * component asks itself before returning null, which is what stops the menu
   * and the page disagreeing about what exists. `page.tsx` asks the same two,
   * for the band alternation.
   *
   * A link to a section that did not render would scroll nowhere: the fragment
   * has no element, so the browser stays put and the menu closes on a visitor
   * who pressed something and got nothing.
   */
  const present: Record<SectionKey, boolean> = {
    about: true,
    services: true,
    process,
    projects: work,
    contact: true,
  }

  // `{pathname: '/', hash}` rather than a bare `#services`: the header also
  // renders on the legal pages, where those sections do not exist and a bare
  // fragment would be a link that visibly does nothing. This form scrolls when
  // already home, and navigates home first when it isn't.
  const links = SECTIONS.filter((section) => present[section.key]).map(
    (section) => ({
      key: section.id,
      href: { pathname: '/', hash: section.id } as const,
      label: tMenu(section.key),
    }),
  )

  // The wordmark, written once and rendered twice: here in the top bar, and
  // again inside the open mobile overlay, which is opaque and covers this one.
  // Built as a variable rather than a second copy of the markup so the two
  // cannot drift — see the `brand` prop in `MobileMenu`.
  const brand = (
    <Link
      href={{ pathname: '/', hash: '#main' }}
      aria-label={t('home')}
      // The trailing dot grows over this. `data-cursor` marks every
      // pressable thing on the site and nothing else — see `CursorDot`.
      data-cursor=""
      className="text-lg font-semibold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current"
    >
      {/* The link keeps its own aria-label, which is the logo's accessible
          name — the SVG itself is aria-hidden. */}
      <Logo className="w-28 sm:w-32" />
    </Link>
  )

  return (
    <HeaderShell overImage={overImage}>
      {brand}

      {/* Desktop.
          `lg` (1024px) and not `md` (768px), and the breakpoint is a
          measurement rather than a preference. RE-MEASURED after the labels
          became 12px tracked capitals, because every number here is a
          consequence of the type: the Spanish row — the 128px wordmark, the
          24px gap, and a 667px group holding five labels, ES / EN and the theme
          icon — wants 819px, and first fits at an 867px viewport. `md` gives it
          720px, so the row would still wrap there. `lg` is the first step past
          867 and now leaves 205px spare, against 144px before.

          The group barely moved — 680px to 667px — and that is worth knowing
          rather than assuming: the shorter words and the smaller size give back
          almost exactly what 0.18em of tracking takes. Do not read "the labels
          got shorter" as "the header has room now".

          English wants 724px and is never the constraint — Spanish sets this
          breakpoint, as it sets the type. A wrapped header is worse than the
          menu at this width, so the two links that pushed it over take the
          whole row into the hamburger instead. The `lg:hidden` on `MobileMenu`
          below is the other half of this pair and has to move with it. */}
      <div className="hidden items-center gap-8 lg:flex">
        <nav aria-label={t('primary')}>
          <ul className={`flex items-center gap-8 ${MENU_LABEL_CLASS}`}>
            {links.map((link) => (
              <li key={link.key}>
                <Link
                  href={link.href}
                  data-cursor=""
                  className="transition-opacity hover:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <LocaleSwitcher />
        <ThemeToggle defaultTheme={defaultTheme} />
      </div>

      {/* Mobile. The same links again, rendered on the server and handed to the
          overlay as children. The two navs carry different aria-labels so
          assistive tech does not announce two identical landmarks. */}
      <MobileMenu brand={brand}>
        <nav aria-label={t('mobile')}>
          {/* THE DISPLAY FACE, AND WHY IT IS ALLOWED HERE.
              40px clears the 28px floor the Didone is held to by a wide margin
              — see the note on the display steps in globals.css. It is written
              as an arbitrary size rather than taken from the scale because none
              of the steps is 40px: `--text-h3` tops out at 32 and `--text-h2`
              floors at 36 and then grows with the viewport, which is exactly
              what a fixed overlay does not want. An arbitrary size carries no
              leading or tracking of its own, so both are stated: `leading-tight`
              because 40px display type set at the body's 1.6 would rag apart,
              and the h2 step's -0.02em because that is the tracking every other
              title on the site at this scale already has.

              Normal case, not the capitals of the desktop row: this is the one
              place the menu is the page rather than a strip above it, and the
              labels are reading size here.

              `gap-1` rather than the old `gap-6`: at 40px with tight leading
              the lines carry their own rhythm, and six units of space between
              them read as six separate buttons rather than one list. */}
          <ul className="flex flex-col gap-1">
            {links.map((link) => (
              // `data-menu-item` is the stagger: one rule, `nth-child` delays,
              // and no JavaScript. See `@keyframes menu-rise` in globals.css,
              // which also explains why the animation cannot live in Motion.
              <li key={link.key} data-menu-item="">
                <Link
                  href={link.href}
                  // Tagged even though the overlay only exists below `lg`: a
                  // narrow desktop WINDOW is still a mouse, and `(hover: none)`
                  // is what actually decides whether there is a dot at all.
                  data-cursor=""
                  className="font-display inline-block py-1 text-[2.5rem] leading-tight tracking-[-0.02em] transition-opacity hover:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-jb-700"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        {/* The same pair as the desktop row, in the same order and the same
            type scale — the overlay is where both live on a phone, because the
            collapsed header is the wordmark and the word "Menú" and nothing
            else.

            The rule above them is the brief's, and it is the page's own
            `--color-line` so it is the same hairline that separates two
            sections and draws every form field's border. It also does the
            grouping the old `gap-10` was doing by distance alone: the links are
            the menu, these two are the settings. */}
        <div className="border-line mt-10 flex items-center gap-8 border-t pt-8">
          <LocaleSwitcher />
          <ThemeToggle defaultTheme={defaultTheme} />
        </div>
      </MobileMenu>
    </HeaderShell>
  )
}
