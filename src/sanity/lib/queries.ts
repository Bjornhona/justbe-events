import type { PortableTextBlock } from '@portabletext/react'
import { defineQuery } from 'next-sanity'

import { client } from './client'
import type { Locale, LocaleString, LocaleText } from './locale'

/**
 * GROQ projections omit any attribute that evaluates to null, so anything the
 * schema does not mark `required` is optional here as well as nullable.
 */
type Maybe<T> = T | null | undefined

// --- shared shapes -------------------------------------------------------

/**
 * An image as it comes out of GROQ: still a reference, because `urlFor()` in
 * `./image` builds the URL from the ref and the hotspot/crop.
 */
export type SanityImage = {
  asset?: Maybe<{ _ref: string; _type: 'reference' }>
  hotspot?: Maybe<{ x: number; y: number; width: number; height: number }>
  crop?: Maybe<{ top: number; bottom: number; left: number; right: number }>
  alt?: Maybe<LocaleString>
}

export type Seo = {
  metaTitle?: Maybe<LocaleString>
  metaDescription?: Maybe<LocaleText>
  ogImage?: Maybe<SanityImage>
}

export type Pillar = 'imagine' | 'build' | 'live'

const IMAGE_FIELDS = /* groq */ `
  asset,
  hotspot,
  crop,
  alt
`

const SEO_FIELDS = /* groq */ `
  metaTitle,
  metaDescription,
  ogImage { ${IMAGE_FIELDS} }
`

/**
 * The three pillars have a meaning-order (imagine → build → live) that is not
 * their alphabetical order, so `order(pillar)` would put "build" first. Rank
 * them explicitly, sort on the rank, then drop it from the payload.
 */
const PILLAR_RANK = /* groq */ `
  select(
    pillar == "imagine" => 0,
    pillar == "build" => 1,
    pillar == "live" => 2,
    3
  )
`

// --- site settings -------------------------------------------------------

/**
 * The press quote. Every field is independently optional, but `quote` is the
 * one that decides whether the section exists at all — see `Forbes`.
 */
export type Press = {
  quote?: Maybe<LocaleString>
  sourceName?: Maybe<string>
  sourceUrl?: Maybe<string>
  portrait?: Maybe<SanityImage>
}

/**
 * One cleared client logo. There is no `permissionGranted` on this type on
 * purpose: by the time a value reaches here the flag has already been applied
 * in the GROQ, so an uncleared entry has no representation in TypeScript at
 * all. A component cannot read the flag, and therefore cannot get it wrong.
 */
export type ClientLogo = {
  name: string
  /**
   * The asset RESOLVED, not a reference: logos are SVG as often as PNG, and
   * Sanity does not transform SVG, so there is nothing for `urlFor` to build.
   * The intrinsic size comes along because `Clients` balances the logos against
   * each other by aspect ratio.
   */
  logo?: Maybe<{
    url: string
    width?: Maybe<number>
    height?: Maybe<number>
  }>
  order?: Maybe<number>
}

/**
 * One step of "Cómo trabajamos". Both fields are `required` in the schema, so
 * a published step has them; the number is not among them because it is the
 * position in the array, not a field — see `Process`.
 */
export type ProcessStep = {
  _key: string
  title: LocaleString
  body: LocaleText
}

/**
 * One row of the Servicios list — its big name and the line or two beside it.
 *
 * NOT the contact form's event type. That one is `EventType` in `lib/contact.ts`
 * and is a closed set of ASCII slugs that travel to HubSpot; this is editable
 * copy that is read on the page. The two share a Spanish label and nothing else,
 * and neither is derived from the other — see `objects/eventType.ts`.
 *
 * `name` is `required` in the schema so a published row has one. `description`
 * is optional: a row with a name and no description is a legitimate row.
 */
export type EventTypeRow = {
  _key: string
  name: LocaleString
  description?: Maybe<LocaleText>
}

export type SiteSettingsQueryResult = {
  _id: string
  brandName?: Maybe<string>
  /** The hero's top line, in menu-sized caps. Empty means no label at all. */
  heroLabel?: Maybe<LocaleString>
  /**
   * The hero's headline, in the asterisk grammar `lib/accent.tsx` defines —
   * except that here the marked run is a LINE rather than a word. Empty falls
   * back to the catalogue — see `Hero`.
   */
  heroHeadline?: Maybe<LocaleString>
  /** The small text under the hero's rule. Empty falls back to the catalogue. */
  heroIntro?: Maybe<LocaleString>
  /**
   * The moving band's words, separated by commas. Empty means no band — see
   * `MovingBand`.
   */
  marqueePhrase?: Maybe<LocaleString>
  /**
   * D3's four opening sentences, one per titled section, in the asterisk
   * grammar `lib/accent.tsx` defines. Each is independent and each is optional:
   * an empty one renders the section's small title alone, exactly as before.
   * `Contact` and `People` have none on purpose — the first already carries a
   * large title and the second is Barbara's own band. See `SectionHeading`.
   */
  aboutOpening?: Maybe<LocaleString>
  servicesOpening?: Maybe<LocaleString>
  processOpening?: Maybe<LocaleString>
  projectsOpening?: Maybe<LocaleString>
  /** The Servicios list, in the order the rows are read. Empty means the
   *  section shows only the "Qué incluye" block — see `Pillars`. */
  eventTypes?: Maybe<EventTypeRow[]>
  /** The text above that block. Empty means the three columns alone. */
  servicesIncludes?: Maybe<LocaleText>
  /** The company's standing introduction — see `Positioning`. */
  about?: Maybe<LocaleText>
  /** Optional. Absent means the introduction runs full measure, not a gap. */
  aboutImage?: Maybe<SanityImage>
  /**
   * `'claro' | 'oscuro'`, but typed as a string: this is the one field whose
   * value reaches the browser as a CSS class, and narrowing it is `lib/theme`'s
   * job — `resolveTheme` turns anything unexpected, null included, into the
   * default. Documents published before the field existed return nothing here.
   */
  defaultTheme?: Maybe<string>
  heroImage?: Maybe<SanityImage>
  /**
   * `'normal' | 'mas' | 'mucho'`, and a string here for the same reason
   * `defaultTheme` is one: it is narrowed where it is used, not where it is
   * fetched. `heroDim` in `lib/hero.ts` turns anything else — null, an old
   * value, a typo — into `normal`.
   */
  heroImageDim?: Maybe<string>
  /** Resolved CDN URL of the hero video, or null when none is uploaded. */
  heroVideoUrl?: Maybe<string>
  /** The process steps, in the order they are read. Empty means no section. */
  process?: Maybe<ProcessStep[]>
  /** The four home-page figures. Each is shown only if it has a value. */
  yearsActive?: Maybe<number>
  eventsDelivered?: Maybe<number>
  attendeesTotal?: Maybe<number>
  countriesCount?: Maybe<number>
  /** Already filtered to cleared brands — see the query. Never includes an
   *  entry whose `permissionGranted` is false, logo included. `Clients` needs
   *  three before it renders anything. */
  clients?: Maybe<ClientLogo[]>
  press?: Maybe<Press>
  email?: Maybe<string>
  showPhonePublicly?: Maybe<boolean>
  /** Already gated on `showPhonePublicly` — null means do not render a phone. */
  phone?: Maybe<string>
  whatsapp?: Maybe<string>
  legalName?: Maybe<string>
  nif?: Maybe<string>
  address?: Maybe<string>
  defaultSeo?: Maybe<Seo>
} | null

/**
 * The singleton. `_id == "siteSettings"` matches the published document only —
 * the draft lives at `drafts.siteSettings` — so this cannot leak an unpublished
 * fiscal address.
 *
 * `showPhonePublicly` is applied here rather than in the components: the number
 * is Barbara's personal mobile, and gating it once at the query means no future
 * component can render it by forgetting the flag.
 *
 * `clients` is gated on the same principle, one step harder. `phone` and the
 * project `client` blank a single field with `select()`; this filters the array
 * itself, so an uncleared brand contributes no object at all — no name, and no
 * `logo.asset` for an image URL to be built from. Blanking fields would still
 * have put the asset reference on the wire. Keep the filter on the array.
 */
export const siteSettingsQuery = defineQuery(`
  *[_id == "siteSettings"][0] {
    _id,
    brandName,
    heroLabel,
    heroHeadline,
    heroIntro,
    marqueePhrase,
    aboutOpening,
    servicesOpening,
    processOpening,
    projectsOpening,
    // Not ordered: the array's own order is the order of the rows, and the
    // numbering on the page is counted from it — the same decision the process
    // steps below make, for the same reason. No backticks in a comment inside
    // this template literal: they close it. _key comes along because it is the
    // only stable identity an array member has.
    eventTypes[] {
      _key,
      name,
      description
    },
    servicesIncludes,
    about,
    aboutImage { ${IMAGE_FIELDS} },
    defaultTheme,
    heroImage { ${IMAGE_FIELDS} },
    heroImageDim,
    "heroVideoUrl": heroVideo.asset->url,
    // Not ordered: the array's own order is the order of the steps, and
    // sorting a sequence that is already sequential could only break it. _key
    // comes along because it is the only stable identity an array member has —
    // React needs it, and an index would re-key every row when one is dragged.
    process[] {
      _key,
      title,
      body
    },
    yearsActive,
    eventsDelivered,
    attendeesTotal,
    countriesCount,
    "clients": clients[permissionGranted == true] | order(coalesce(order, 999) asc) {
      name,
      "logo": logo.asset-> {
        url,
        "width": metadata.dimensions.width,
        "height": metadata.dimensions.height
      },
      order
    },
    press {
      quote,
      sourceName,
      sourceUrl,
      portrait { ${IMAGE_FIELDS} }
    },
    email,
    showPhonePublicly,
    "phone": select(showPhonePublicly == true => phone),
    whatsapp,
    legalName,
    nif,
    address,
    defaultSeo { ${SEO_FIELDS} }
  }
`)

/**
 * The settings singleton, or null when nobody has created it yet — which the
 * components treat as "every field is empty" rather than as an error.
 *
 * Same deal as `getLegalPage`: plain `client.fetch` with `revalidate`, because
 * the `sanityFetch` helper needs <SanityLive /> mounted in the layout and it is
 * not. Five minutes is the window every other call site on this query uses.
 *
 * Several sections of the home page want this document, and calling it per
 * section is one request, not five: Next memoises identical `fetch`es within a
 * render pass, and the 300s entry is shared across them anyway.
 */
export async function getSiteSettings(): Promise<SiteSettingsQueryResult> {
  return client.fetch<SiteSettingsQueryResult>(
    siteSettingsQuery,
    {},
    { next: { revalidate: 300 } },
  )
}

// --- services ------------------------------------------------------------

export type ServiceListItem = {
  _id: string
  title: LocaleString
  pillar: Pillar
  description?: Maybe<LocaleText>
  order?: Maybe<number>
}

export type ServicesQueryResult = ServiceListItem[]

/** All services, grouped by pillar in narrative order, then by manual order. */
export const servicesQuery = defineQuery(`
  *[_type == "service"] {
    _id,
    title,
    pillar,
    description,
    order,
    "pillarRank": ${PILLAR_RANK}
  } | order(pillarRank asc, coalesce(order, 999) asc) {
    _id,
    title,
    pillar,
    description,
    order
  }
`)

// --- team ----------------------------------------------------------------

/**
 * One person, as the site is allowed to show them.
 *
 * There is no `consentGranted` on this type, exactly as there is none on
 * `ClientLogo`, and for the same reason: by the time a value reaches here the
 * flag has already been applied in the GROQ, so somebody who has not consented
 * has no representation in TypeScript at all. A component cannot read the flag,
 * and therefore cannot get it wrong.
 */
export type TeamMember = {
  _id: string
  name: string
  role: LocaleString
  bio?: Maybe<LocaleText>
  photo?: Maybe<SanityImage>
  order?: Maybe<number>
}

export type TeamQueryResult = TeamMember[]

/**
 * Everyone who has agreed in writing to appear.
 *
 * The consent gate is this filter and nothing else — never a check in a
 * component. Filtering the documents rather than blanking their fields is the
 * `clients` rule applied to people: somebody without consent contributes no
 * object at all, so their name is not in the payload and neither is the asset
 * reference their photo could be rebuilt from. Blanking fields would still have
 * put both on the wire for anyone to read in devtools.
 *
 * Drafts are a second gate, already closed: the shared client pins
 * `perspective: 'published'`, so an unpublished person cannot come back from
 * here however the flag is set.
 *
 * People with no `order` sort last and then by name, so adding somebody cannot
 * silently move them to the front of the team.
 */
export const teamQuery = defineQuery(`
  *[_type == "teamMember" && consentGranted == true]
    | order(coalesce(order, 999) asc, name asc) {
    _id,
    name,
    role,
    bio,
    photo { ${IMAGE_FIELDS} },
    order
  }
`)

// --- projects ------------------------------------------------------------

export type FeaturedProject = {
  _id: string
  title: LocaleString
  slug?: Maybe<string>
  /** Non-null only when the brand has given written permission. */
  client?: Maybe<string>
  /** Non-null only when the brand has given written permission. */
  clientLogo?: Maybe<SanityImage>
  /** e.g. "una multinacional de alimentación" — always safe to render. */
  anonymousLabel: LocaleString
  eventType: LocaleString
  city?: Maybe<string>
  year?: Maybe<number>
  attendees?: Maybe<number>
  pillar?: Maybe<Pillar>
  heroImage: SanityImage
  /** True while the images are generic stand-ins rather than real photos. */
  isPlaceholder?: Maybe<boolean>
  order?: Maybe<number>
}

export type FeaturedProjectsQueryResult = FeaturedProject[]

/**
 * Featured projects for the home page.
 *
 * The permission model is enforced here, not in the components. `client` and
 * `clientLogo` are only projected when `permissionGranted` is true, so an
 * uncleared brand name never leaves Sanity — it is not in the JSON payload for
 * anyone to read in devtools. Components render `client ?? anonymousLabel`.
 *
 * Projects with no `order` sort last rather than first, so a newly created
 * project cannot silently jump to the top of the home page.
 */
export const featuredProjectsQuery = defineQuery(`
  *[_type == "project" && featured == true] | order(coalesce(order, 999) asc) {
    _id,
    title,
    "slug": slug.current,
    "client": select(permissionGranted == true => client),
    "clientLogo": select(permissionGranted == true => clientLogo { ${IMAGE_FIELDS} }),
    anonymousLabel,
    eventType,
    city,
    year,
    attendees,
    pillar,
    heroImage { ${IMAGE_FIELDS} },
    isPlaceholder,
    order
  }
`)

// --- legal pages ---------------------------------------------------------

/**
 * The rich-text half of `localeBlock`: one Portable Text array per language,
 * with the same "Spanish is written first, English arrives later" rule as every
 * other locale field. Read it with `pickLocaleArray`, not by indexing directly,
 * so a half-translated page falls back instead of rendering empty.
 */
export type LocaleBlocks = {
  [K in Locale]?: Maybe<PortableTextBlock[]>
}

export type LegalPageQueryResult = {
  title: LocaleString
  body?: Maybe<LocaleBlocks>
  /** `YYYY-MM-DD`, as Sanity's `date` type stores it. */
  lastUpdated?: Maybe<string>
} | null

/**
 * One legal page by slug — aviso legal, privacidad, cookies.
 *
 * The slug is not localised. `legalPage.slug` is generated from `title.es`, so
 * there is a single document per policy and the localised *route* (/privacidad
 * vs /privacy, from `routing.pathnames`) maps onto it. Callers pass the Sanity
 * slug, not the URL segment the visitor sees.
 */
export const legalPageQuery = defineQuery(`
  *[_type == "legalPage" && slug.current == $slug][0] {
    title,
    body,
    lastUpdated
  }
`)

/**
 * Fetches one legal page, or null when no document has that slug — which is the
 * normal state for a policy nobody has written yet, not an error. Callers decide
 * between `notFound()` and rendering nothing.
 *
 * Plain `client.fetch` with `revalidate`, matching Contact and Footer: the
 * `sanityFetch` helper needs <SanityLive /> mounted in the layout, and it is
 * not. Five minutes is the same window those use — legal text changes rarely,
 * and when it does it is not urgent to the second.
 */
export async function getLegalPage(
  slug: string,
): Promise<LegalPageQueryResult> {
  return client.fetch<LegalPageQueryResult>(
    legalPageQuery,
    { slug },
    { next: { revalidate: 300 } },
  )
}
