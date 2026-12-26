import type { Metadata } from "next";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { clashDisplay, satoshi } from "@/app/fonts";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SmoothScroll from "@/components/SmoothScroll";
import CursorDot from "@/components/CursorDot";
import { THEME_SCRIPT, resolveTheme, themeClass } from "@/lib/theme";
import { getSiteSettings } from "@/sanity/lib/queries";
import "../globals.css";

// TODO — LAUNCH DAY: see the full list in `src/app/robots.ts`. In short:
// drop SITE_GATE and PREVIEW_KEY from Vercel, set NEXT_PUBLIC_SITE_LIVE=true,
// and delete the coming-soon half of the gate. Maintenance mode stays.
//
// `robots` is NOT set here any more. It moved up to `src/app/layout.tsx` so the
// `noindex` covers every route the deploy serves, `/studio` and `/gate`
// included, rather than only the localised ones. Do not reinstate it here: two
// copies of the same flag is how one of them gets left behind on launch day.
export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL!),
  title: "B Events",
  description: "Eventos y Experiencias",
};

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
      className={`${satoshi.variable} ${clashDisplay.variable} h-full antialiased ${themeClass(theme)}`}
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
