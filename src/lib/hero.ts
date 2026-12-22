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
