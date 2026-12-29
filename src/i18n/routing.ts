// src/i18n/routing.ts
import {hasLocale} from 'next-intl'
import {defineRouting} from 'next-intl/routing'
import {createNavigation} from 'next-intl/navigation'

import type {Locale} from '@/sanity/lib/locale'

export const routing = defineRouting({
  locales: ['es', 'en'],
  defaultLocale: 'es',

  // 'always' puts the locale in every URL, including the default:
  // www.b-events.es/es and www.b-events.es/en.
  // Cleaner for hreflang and avoids an ambiguous root.
  localePrefix: 'always',

  // Localised routes. Spanish is the primary market, so the Spanish
  // paths are the real ones and English mirrors them.
  pathnames: {
    '/': '/',
    // '/services': {es: '/servicios', en: '/services'},
    // '/work': {es: '/proyectos', en: '/work'},
    // '/work/[slug]': {es: '/proyectos/[slug]', en: '/work/[slug]'},
    // '/about': {es: '/nosotros', en: '/about'},
    // '/news': {es: '/noticias', en: '/news'},
    // '/news/[slug]': {es: '/noticias/[slug]', en: '/news/[slug]'},
    // '/contact': {es: '/contacto', en: '/contact'},
    '/legal-notice': {es: '/aviso-legal', en: '/legal-notice'},
    '/privacy': {es: '/privacidad', en: '/privacy'},
    '/cookies': {es: '/cookies', en: '/cookies'},
  },
})

// Use these instead of next/link and next/navigation everywhere in the app —
// they keep the locale and the localised path in sync automatically.
export const {Link, redirect, usePathname, useRouter, getPathname} =
  createNavigation(routing)

/**
 * Narrows a `[locale]` route param to the locales the site actually has.
 *
 * Next types a route param as `string`; everything downstream wants `'es' |
 * 'en'`. The [locale] layout calls `notFound()` for anything else, so the
 * fallback is unreachable through a real request — but `generateMetadata` is
 * resolved BEFORE that layout runs, so metadata cannot lean on it. This exists
 * so each caller is total on its own rather than trusting a guarantee made
 * somewhere up the tree.
 */
export function toLocale(value: string): Locale {
  return hasLocale(routing.locales, value) ? value : routing.defaultLocale
}
