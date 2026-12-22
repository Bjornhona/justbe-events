import { getTranslations } from 'next-intl/server'

import Logo from '@/components/Logo'
import { Link } from '@/i18n/routing'
import { heroState } from '@/lib/hero'
import { resolveTheme } from '@/lib/theme'
import { getSiteSettings } from '@/sanity/lib/queries'

import { HeaderShell } from './header/HeaderShell'
import { LocaleSwitcher } from './header/LocaleSwitcher'
import { MobileMenu } from './header/MobileMenu'
import { ThemeToggle } from './header/ThemeToggle'
import { SECTIONS } from './header/sections'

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
  const [t, settings] = await Promise.all([
    getTranslations('Nav'),
    getSiteSettings(),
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

  // `{pathname: '/', hash}` rather than a bare `#services`: the header also
  // renders on the legal pages, where those sections do not exist and a bare
  // fragment would be a link that visibly does nothing. This form scrolls when
  // already home, and navigates home first when it isn't.
  const links = SECTIONS.map((section) => ({
    key: section.id,
    href: { pathname: '/', hash: section.id } as const,
    label: t(section.key),
  }))

  return (
    <HeaderShell overImage={overImage}>
      <Link
        href={{pathname: "/", hash: "#main"}}
        aria-label={t('home')}
        className="rounded-xs text-lg font-semibold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current"
      >
        {/* The link keeps its own aria-label, which is the logo's accessible
            name — the SVG itself is aria-hidden. */}
        <Logo className="w-28 sm:w-32" />
      </Link>

      {/* Desktop */}
      <div className="hidden items-center gap-8 md:flex">
        <nav aria-label={t('primary')}>
          <ul className="flex items-center gap-8 text-sm font-medium">
            {links.map((link) => (
              <li key={link.key}>
                <Link
                  href={link.href}
                  className="rounded-xs transition-opacity hover:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current"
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
      <MobileMenu>
        <nav aria-label={t('mobile')}>
          <ul className="flex flex-col gap-6">
            {links.map((link) => (
              <li key={link.key}>
                <Link
                  href={link.href}
                  className="rounded-xs text-3xl font-semibold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-jb-700"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        {/* The same pair as the desktop row, in the same order and the same
            type scale — the overlay is where both live on a phone, because the
            collapsed header is the wordmark and the burger and nothing else. */}
        <div className="flex items-center gap-8">
          <LocaleSwitcher />
          <ThemeToggle defaultTheme={defaultTheme} />
        </div>
      </MobileMenu>
    </HeaderShell>
  )
}
