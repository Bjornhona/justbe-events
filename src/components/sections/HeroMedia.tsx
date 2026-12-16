'use client'

import { useReducedMotion } from 'motion/react'
import Image from 'next/image'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'

/**
 * The hero's media band: the video if there is one, the still image if there
 * is not, and nothing at all if neither has been uploaded.
 *
 * ── THE TEXT NEVER SITS ON THIS ───────────────────────────────────────────
 * The band is a sibling of the text, not a backdrop for it. That is the whole
 * reason there is no scrim in here and no colour correction: nothing has to be
 * made legible over a frame we have not seen, so the headline keeps the paper
 * ground and the type keeps its contrast. A footer or a cue positioned over
 * this band would reintroduce the problem — see `Hero`, where the scroll cue is
 * rendered only in the state that has no media under it.
 *
 * ── WHY THE VIDEO ONLY APPEARS AFTER MOUNT ────────────────────────────────
 * `useReducedMotion()` cannot be read on the server: it returns null there and
 * a real answer on the client's very first render, so deciding markup from it
 * is a hydration mismatch — the exact trap documented at length in `HeroText`,
 * where it leaves the hero invisible for good. So the server renders the image
 * and only the image, and the <video> is added once mounted and once the
 * preference is known. Under Reduce Motion it is never added at all: the
 * element is absent from the DOM rather than present and paused.
 *
 * The consequence is that the image is what shows first in every case, which is
 * also what we want — it is the poster.
 *
 * `useSyncExternalStore` is how "has this hydrated yet" is asked, rather than a
 * `useState` flipped in an effect: it is the hook built for a value that differs
 * between server and client, it hands React the server answer during hydration
 * and the real one immediately after, and it keeps this component out of the
 * render-then-set-state-then-render-again pattern the compiler's lint rejects.
 *
 * ── WHY THE BAND KEEPS ITS HEIGHT WHATEVER IS IN IT ───────────────────────
 * The height is on the wrapper and fixed in `svh`, so it is identical on the
 * server and the client, before and after the image decodes, and with or
 * without the video. Nothing in here can shift the text below it.
 *
 * One corner follows from that, and it is deliberate: a video uploaded with no
 * hero image, read by someone with Reduce Motion on, leaves an empty band
 * rather than collapsing it. Collapsing would mean the hero reflows after
 * hydration, which is worse than a gap — and a video with no poster frame is a
 * state the Studio should not be left in anyway.
 */
/**
 * Nothing to subscribe to: hydration happens once and never un-happens, so the
 * snapshot can never change again after the first client render. Module-level
 * constants because `useSyncExternalStore` compares these by identity, and
 * fresh closures would resubscribe on every render.
 */
const noSubscription = () => () => {}
const hydrated = () => true
const notHydrated = () => false

export default function HeroMedia({
  videoSrc,
  imageSrc,
}: {
  /** Resolved CDN URL of `heroVideo`, or null when none is uploaded. */
  videoSrc: string | null
  /** Resolved CDN URL of `heroImage`, or null when none is uploaded. */
  imageSrc: string | null
}) {
  const shouldReduceMotion = useReducedMotion() ?? false
  const isHydrated = useSyncExternalStore(noSubscription, hydrated, notHydrated)
  const [canPlay, setCanPlay] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)

  const showVideo = Boolean(videoSrc) && isHydrated && !shouldReduceMotion

  useEffect(() => {
    if (!showVideo) return

    const video = videoRef.current
    if (!video) return

    // `canplay` may already have fired by the time this effect runs — the
    // element is mounted a render before the listener is attached, and a file
    // that is already in the HTTP cache is ready immediately. Reading
    // `readyState` first is what stops the video sitting at `opacity-0`
    // forever, playing underneath the poster.
    if (video.readyState >= 3 /* HAVE_FUTURE_DATA */) {
      setCanPlay(true)
      return
    }

    const onCanPlay = () => setCanPlay(true)
    video.addEventListener('canplay', onCanPlay)
    return () => video.removeEventListener('canplay', onCanPlay)
  }, [showVideo])

  return (
    <div className="relative h-[70svh] w-full overflow-hidden">
      {imageSrc && (
        // `alt=""` rather than a description: the band carries no information
        // the text band does not already carry, so a screen reader should skip
        // it rather than be read an invented caption. `priority` because this
        // is the page's LCP candidate — it is the first thing above the fold.
        <Image
          src={imageSrc}
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />
      )}

      {showVideo && (
        // Decoration with no controls, no focus stop and no announcement: it
        // says nothing the page does not say in type, and a keyboard user
        // tabbing into a silent loop would be landing on nothing.
        //
        // `preload="metadata"` rather than `auto`: the hero is already
        // fetching an image and a font, and the video has nothing to say in
        // its first frame that the poster does not.
        <video
          ref={videoRef}
          src={videoSrc ?? undefined}
          poster={imageSrc ?? undefined}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-hidden="true"
          tabIndex={-1}
          className={[
            'absolute inset-0 h-full w-full object-cover transition-opacity duration-700',
            // Fades up over the still rather than cutting to it: the video's
            // first frame and the uploaded image are rarely the same frame.
            canPlay ? 'opacity-100' : 'opacity-0',
          ].join(' ')}
        />
      )}
    </div>
  )
}
