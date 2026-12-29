import type { Metadata } from "next";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { bodoniModa, satoshi } from "@/app/fonts";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SmoothScroll from "@/components/SmoothScroll";
import CursorDot from "@/components/CursorDot";
import { THEME_SCRIPT, resolveTheme, themeClass } from "@/lib/theme";
import { imageSource, urlFor } from "@/sanity/lib/image";
import { pickLocale, type Locale } from "@/sanity/lib/locale";
import { getSiteSettings } from "@/sanity/lib/queries";
import "../globals.css";

/**
 * The title and description that ship with the code. They are NOT the site's
 * copy any more — `defaultSeo` in the Studio is — they are what is served when
 * that field is empty, which is the state of a fresh dataset and the state of
 * any single field Barbara has not filled in. Each is substituted on its own:
 * a written title with no description still gets the written title.
 */
const FALLBACK_TITLE = "B Events";
const FALLBACK_DESCRIPTION = "Eventos y Experiencias";

/**
 * Open Graph wants a `language_TERRITORY` tag; next-intl routes on a bare
 * language. Spain for Spanish, and `en_GB` rather than `en_US` for English —
 * the English pages are for international clients of a Barcelona company, not
 * for an American market.
 */
const OG_LOCALE: Record<Locale, string> = {
  es: "es_ES",
  en: "en_GB",
};

/** The OG image, at the size every scraper crops to anyway. */
const OG_IMAGE_WIDTH = 1200;
const OG_IMAGE_HEIGHT = 630;

// TODO — LAUNCH DAY: see the full list in `src/app/robots.ts`. In short:
// drop SITE_GATE and PREVIEW_KEY from Vercel, set NEXT_PUBLIC_SITE_LIVE=true,
// and delete the coming-soon half of the gate. Maintenance mode stays.
//
// `robots` is NOT set here any more. It moved up to `src/app/layout.tsx` so the
// `noindex` covers every route the deploy serves, `/studio` and `/gate`
// included, rather than only the localised ones. Do not reinstate it here: two
// copies of the same flag is how one of them gets left behind on launch day.
//
// This is `generateMetadata` and not a `metadata` object because the title and
// description now come from the CMS in the language of the route — which needs
// both a fetch and the `locale` param, and a segment may export one or the
// other but not both.
//
// It covers every route under `[locale]`, the legal pages included. They
// override the title and leave the rest, which is the intent: the description
// and the sharing image belong to the site, not to the page.
export async function generateMetadata({
  params,
}: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale: localeParam } = await params;
  // The layout below calls `notFound()` for anything that is not a known
  // locale, but metadata is resolved first, so this cannot lean on that.
  const locale = hasLocale(routing.locales, localeParam)
    ? localeParam
    : routing.defaultLocale;

  // The same deduped fetch the layout and `Header` make — no extra round trip.
  const settings = await getSiteSettings();
  const seo = settings?.defaultSeo;

  // `pickLocale` already falls back to Spanish for a field whose English is
  // missing, so `''` here means nobody has written it in either language.
  const title = pickLocale(seo?.metaTitle, locale) || FALLBACK_TITLE;
  const description =
    pickLocale(seo?.metaDescription, locale) || FALLBACK_DESCRIPTION;

  const ogImage = imageSource(seo?.ogImage);

  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL!),
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
      locale: OG_LOCALE[locale],
      siteName: settings?.brandName ?? FALLBACK_TITLE,
      ...(ogImage && {
        images: [
          {
            // Deliberately not `auto('format')`, which the page images use:
            // that serves AVIF to anything that advertises support, and the
            // social scrapers advertise more than they can decode. A plain
            // JPEG is the one format all of them render.
            url: urlFor(ogImage)
              .width(OG_IMAGE_WIDTH)
              .height(OG_IMAGE_HEIGHT)
              .fit("crop")
              .format("jpg")
              .url(),
            width: OG_IMAGE_WIDTH,
            height: OG_IMAGE_HEIGHT,
            // The `seo` schema's image has no alt field of its own, so this is
            // the title rather than a description of the picture. It is read
            // aloud in place of a card nobody can see, and the card says the
            // title — so the title is the honest substitute.
            alt: title,
          },
        ],
      }),
    },
    twitter: {
      // A card with no image is a `summary`; claiming the large-image variant
      // without one renders as a bare link.
      card: ogImage ? "summary_large_image" : "summary",
      title,
      description,
    },
  };
}

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: LayoutProps<"/[locale]">) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  // Opts the segment into static rendering; without it next-intl reads the
  // locale from headers() and every page under [locale] becomes dynamic.
  // next-intl marks this deprecated in favour of next/root-params, but that
  // needs [locale] to sit *above* the root layout — and app/layout.tsx now
  // sits above it so /studio can have its own document shell.
  setRequestLocale(locale);

  // The theme the page is SERVED in — Barbara's default, set in the Studio.
  // Deliberately not `prefers-color-scheme` and deliberately not a cookie: a
  // cookie would be readable here but reading one in a layout opts every
  // segment below it out of static prerendering, and the whole point of a
  // default is that it can be baked in. The visitor's own choice arrives in
  // the browser instead, via the script below. See `lib/theme.ts`.
  //
  // The same deduped fetch `Header` makes, so this costs no extra round trip.
  const theme = resolveTheme((await getSiteSettings())?.defaultTheme);

  return (
    <html
      lang={locale}
      // Opts into Next's handling of the `scroll-behavior: smooth` in
      // globals.css: anchor clicks glide, but route changes still jump to the
      // top instantly instead of scrolling the whole page.
      data-scroll-behavior="smooth"
      // The script below rewrites this class before React ever sees the
      // document, so the class in the DOM is legitimately not the class in this
      // JSX. Without this React calls that a hydration error and recovers by
      // re-rendering — which would undo the correction and flash the page.
      suppressHydrationWarning
      className={`${satoshi.variable} ${bodoniModa.variable} h-full antialiased ${themeClass(theme)}`}
    >
      <head>
        {/* Blocking, inline, and first. It runs while the parser is still
            reading <head>, so a visitor who has chosen a theme never sees a
            frame of the other one — which is the one thing a `useEffect` can
            never promise, however early it runs. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col">
        <NextIntlClientProvider>
          {/* Renders nothing. Mounted here rather than in `app/layout.tsx`
              because that one is also above `/studio`, which scrolls itself.
              See `SmoothScroll`. */}
          <SmoothScroll />
          {/* Renders nothing on the server, nothing on a touch screen and
              nothing under Reduce Motion. Mounted beside `SmoothScroll` and
              for the same reason — `app/layout.tsx` is also above `/studio`.
              See `CursorDot`. */}
          <CursorDot />
          <Header />
          {/* The header is `position: fixed`, so it does not reserve space.
              A page whose first section is not a full-bleed hero needs to
              clear it itself with `pt-18`. */}
          <main id="main" className="flex-1">
            {children}
          </main>
          <Footer />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
