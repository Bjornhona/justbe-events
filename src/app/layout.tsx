import type { Metadata } from "next";

/**
 * Pass-through layout.
 *
 * The real document shell lives one level down, because two branches of the
 * app need different ones: `[locale]/layout.tsx` for the site (localised
 * `lang`, fonts, Tailwind) and `studio/layout.tsx` for Sanity Studio (which
 * styles its own full-height document). Rendering <html>/<body> here would
 * nest them.
 *
 * So this file deliberately renders neither tag — it only exists to satisfy
 * the `app/layout` requirement and keep `/studio` outside `[locale]`.
 *
 * It does carry metadata, though. A layout contributes to the metadata of
 * everything below it whether or not it renders an element, and this is the
 * only layout every route has in common.
 */

// TODO — LAUNCH DAY: this is the `noindex`. It has to come off, and it comes
// off by setting NEXT_PUBLIC_SITE_LIVE=true in Vercel (Production) — not by
// editing this file. See the full launch checklist in `src/app/robots.ts`.
//
// WHY IT LIVES HERE rather than in `[locale]/layout.tsx`, where it used to:
// robots.txt is a request and a meta tag is an instruction, and the instruction
// should travel with every page the deploy serves — including the ones outside
// `[locale]`, which is to say `/studio` and `/gate`. A crawler that ignored
// robots.txt reached those with nothing to tell it otherwise.
//
// Keyed off NEXT_PUBLIC_SITE_LIVE rather than VERCEL_ENV, because the
// production domain is public while the site is still unfinished. Anything
// short of the exact string "true" — unset, preview deploys, local dev — is
// kept out of the index.
//
// Matched pair with `src/app/robots.ts`: that file asks crawlers not to look,
// this tells the ones that looked anyway not to index. Change them together.
const isLive = process.env.NEXT_PUBLIC_SITE_LIVE === "true";

export const metadata: Metadata = {
  ...(isLive ? {} : { robots: { index: false, follow: false } }),
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return children;
}
