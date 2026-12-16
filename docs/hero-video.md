# Hero video and new sections

Three prompts. Same discipline as `design-upgrade.md`: one prompt, one reviewable diff,
approve before commit. Run them in order — V1 touches the hero, V2 and V3 are independent
of each other.

Put this file in `docs/hero-video.md`.

---

## V1 — Hero video layer

> The hero currently renders `HeroText` over the paper background. Add a video layer behind it,
> without changing the existing line-by-line reveal.
>
> **Files**
>
> Create `src/components/HeroVideo.tsx`. It renders, in this order inside a `relative` wrapper:
>
> 1. An `<img>` poster, `absolute inset-0 h-full w-full object-cover`, `aria-hidden`, loaded eagerly.
>    This is always in the DOM — it is what shows before the video is ready, if the video fails,
>    and when motion is reduced.
> 2. A `<video>` on top of the poster, same positioning, with exactly these attributes:
>    `autoPlay muted loop playsInline preload="metadata"`, `aria-hidden`, and `tabIndex={-1}`.
>    Omit it entirely when `useReducedMotion()` returns true — do not render it hidden.
> 3. A scrim `div`, `absolute inset-0`, so the headline stays legible over any frame.
>    Use a vertical gradient from `--color-ink-deep` at 55% opacity down to 20%, not a flat tint.
> 4. `{children}`, in a `relative` wrapper so it sits above all three.
>
> Props: `src`, `poster`, `children`. Nothing else.
>
> **Behaviour**
>
> - The video must never be focusable or announced. It carries no information.
> - No controls, no play button, no click handler.
> - If `src` is not provided, render the poster and skip the `<video>` element.
> - Fade the video in over the poster on `canplay` so there is no flash of a different frame:
>   start at `opacity-0`, add `opacity-100` with a 700ms transition once it can play.
> - Wrap the fade state in a `useState` and guard against the event firing before mount.
>
> **Wiring**
>
> In the hero section, wrap the existing `HeroText` in `HeroVideo`. Read `src` and `poster`
> from `/video/hero.mp4` and `/video/hero-poster.webp` as plain string constants for now —
> do not add Sanity fields in this prompt.
>
> The hero keeps `min-h-svh` and its current padding. The video must not change the hero's height.
>
> **Acceptance**
>
> - With no files present at those paths the hero still renders and the layout is unchanged.
> - With "Reduce motion" on in System Settings, no `<video>` element is in the DOM.
> - With JavaScript disabled the poster shows.
> - The existing hero reveal still runs and is still gated on fonts being ready.
> - Lighthouse: the hero is not reported as a layout shift.

---

## V2 — "Cómo trabajamos" section

> Add a new section between "Qué hacemos" and "Experiencias" that renders a numbered process.
>
> **Schema**
>
> Add `processStep` as an object type in `src/sanity/schemaTypes/objects/`:
>
> - `title` — `localeString`, required
> - `body` — `localeText`, required
>
> Add a `process` field to the `siteSettings` document: an array of `processStep`, with
> `validation: Rule => Rule.max(8)`. Give it a preview that shows the Spanish title so the
> Studio list is readable.
>
> **Component**
>
> Create `src/components/sections/Process.tsx`. Numbered list, one row per step:
> the number in `--color-jb-600` at display scale, the title in Clash Display, the body
> in Satoshi at body size. Asymmetric — the number sits in a narrow left column on desktop
> and above the title on mobile.
>
> Wrap the rows in the existing `Reveal` component with `stagger`, so they arrive in sequence.
>
> Use `Section` with `tone="paper"`. Render nothing at all if `process` is empty or missing.
>
> **Query**
>
> Extend the existing `siteSettings` GROQ query to pull `process`. Do not create a second query.
>
> **Acceptance**
>
> - Empty `process` array renders no section and no empty padding.
> - Six steps render without the numbers wrapping or the grid overflowing at 375px wide.
> - Both locales render, and a step missing its English title falls back to Spanish rather
>   than rendering blank.

---

## V3 — Team section

> Add a team section. The content does not exist yet, so this prompt builds the structure
> and leaves it empty.
>
> **Schema**
>
> Create `teamMember` as a document type in `src/sanity/schemaTypes/documents/`:
>
> - `name` — string, required
> - `role` — `localeString`, required
> - `bio` — `localeText`, optional
> - `photo` — image with hotspot enabled, optional
> - `order` — number, for manual sorting
> - `consentGranted` — boolean, **defaults to false**, with this description:
>   "Only tick this once the person has confirmed in writing that we may publish their name
>   and photo. Without it they will not appear on the website."
>
> **Gating**
>
> Filter on `consentGranted == true` **in the GROQ query**, exactly as `permissionGranted`
> is handled for projects. A person without consent must never reach the JSON payload —
> do not filter in the component.
>
> **Component**
>
> Create `src/components/sections/Team.tsx`. A grid of portraits: square images, name in
> Clash Display, role in Satoshi in `--color-ink-muted`. Three columns on desktop, two on
> tablet, one on mobile. `Reveal` with `stagger`.
>
> Use `Section` with `tone="alt"` so it separates from the sections either side.
> Render nothing if no members come back.
>
> **Acceptance**
>
> - A `teamMember` with `consentGranted` false is absent from the query result, verified
>   with a GROQ query in the Vision tab, not just visually.
> - Zero consented members renders no section.
> - A member with no photo renders name and role without a broken image box.

---

## When the video arrives

Not a prompt — run these yourself on the master file.

**Compress for the web.** Audio stripped entirely, which also guarantees autoplay works:

```bash
ffmpeg -i master.mov \
  -an \
  -vf "scale=1920:-2" \
  -c:v libx264 -profile:v high -pix_fmt yuv420p \
  -crf 23 -preset slow \
  -movflags +faststart \
  public/video/hero.mp4
```

Check the result is under about 4 MB. If it is bigger, raise `-crf` to 25 or 26 before you
touch the resolution — a slightly softer 1080p looks better than a clean 720p scaled up.

**Pull the poster** from a frame that matches what the first loop frame looks like:

```bash
ffmpeg -ss 00:00:00.1 -i public/video/hero.mp4 -frames:v 1 -q:v 2 poster.jpg
cwebp -q 82 poster.jpg -o public/video/hero-poster.webp
```

**Check the loop is seamless** before you commit it — play it twice through and watch the join:

```bash
ffplay -loop 0 public/video/hero.mp4
```

If there is a visible jump, ask the editor to fix it in the edit. Do not try to fix it with a
crossfade here; it shows.

**Keep the master out of the repo.** Add `*.mov` and `*.mxf` to `.gitignore` and store the
original in Barbara's Drive. Only the compressed `hero.mp4` is committed.

