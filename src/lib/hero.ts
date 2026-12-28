import { imageSource } from '@/sanity/lib/image'
import type { SiteSettingsQueryResult } from '@/sanity/lib/queries'

/**
 * Which of the hero's three shapes the uploaded media asks for.
 *
 * This lives here, and not inline in `Hero`, because two components have to
 * agree on it. The hero draws itself from this, and the header reads the same
 * answer to decide whether its wordmark is ink or paper — in the `overlay`
 * state the photograph runs underneath the header, and a `text-ink` wordmark on
 * a dark frame is invisible. Two copies of "an image and no video" in two files
 * is one copy too many: the day a third media field is added, the header would
 * go on colouring itself from the old rule and nobody would notice until a
 * screenshot.
 *
 *   'bands'    A video is uploaded. Media band above, type below on paper, and
 *              NO scrim — see `Hero`.
 *   'overlay'  A still and no video. One full-bleed band, type over the image.
 *   'bare'     Neither. The original hero: one screen of paper.
 *
 * A video with no still is still `bands`: the band keeps its height and the
 * poster is simply missing, which `HeroMedia` documents as a deliberate corner.
 */
export type HeroState = 'bands' | 'overlay' | 'bare'

export function heroState(
  settings: SiteSettingsQueryResult | null | undefined,
): HeroState {
  if (settings?.heroVideoUrl) return 'bands'
  return imageSource(settings?.heroImage) ? 'overlay' : 'bare'
}

/**
 * How dark the one layer over the photograph is — "Oscurecer la foto" in the
 * Studio, and the only thing on the site that dims Barbara's image.
 *
 * Three steps rather than a number, which `siteSettings` argues in Spanish
 * where Barbara will read it. What belongs here is the narrowing: the field is
 * a free string on the wire, documents published before it existed return
 * nothing, and every one of those cases has to come out as the photograph
 * looking exactly as it did before the field was added. So `normal` is reached
 * by default rather than by a special case for null.
 *
 * Spanish values, like `defaultTheme`'s `claro`/`oscuro` and for the reason
 * `lib/theme.ts` sets out at length: what the Studio offers and what is stored
 * are one vocabulary, not two with a mapping in between.
 *
 * The three alphas are a range, not a scale. 50% is where the design is
 * measured and where the photograph is meant to live; 70% is the step that
 * holds every contrast bar on a PURE WHITE frame, which is the worst image that
 * can be uploaded; 60% is for a frame that is bright but not white. Nothing
 * outside 50–70 is offered — under it the headline fails on a light image, over
 * it there is no photograph left to look at. `Hero` has the measurements and
 * writes the classes.
 */
export type HeroDim = 'normal' | 'mas' | 'mucho'

export function heroDim(
  settings: SiteSettingsQueryResult | null | undefined,
): HeroDim {
  const value = settings?.heroImageDim
  return value === 'mas' || value === 'mucho' ? value : 'normal'
}
