# Launch plan

Replaces `docs/launch.md` and `docs/hero-and-content.md`. Delete both.

Keep `docs/hero-video.md` for **V1 only** — the video layer, for January. V2 and V3 there are
superseded by P1 and P2 below.

Run in order. One prompt, one reviewable diff, approve before commit.

---

## Order of work

**Today**

- [ ] H1 — copy fields, and split the dark band from the numbers
- [ ] H2 — hero in three media states
- [ ] H3 — pillar column layout
- [ ] Studio: `claim`, `heroLead`, `philosophy`, `about`
- [ ] Studio: rebuild the service list
- [ ] Studio: the four SEO fields
- [ ] P1 — Cómo trabajamos, then paste the six steps
- [ ] P2 — founder block, then paste Barbara's bio

**Tomorrow morning**

- [ ] OG share image, 1200 × 630
- [ ] Registry data into the legal page
- [ ] P3 — the cleanup
- [ ] Gate off, `noindex` on, form tested on production

---

## H1 — Copy fields that don't exist yet

> Three pieces of copy are hardcoded in components, and `claim` exists in the schema but is read
> nowhere — which is why editing it changes nothing on the page.
>
> **Schema.** Add to `siteSettings`, directly after `claim`:
>
> - `heroLead` — `localeString`, description: "La línea pequeña bajo el titular."
> - `philosophy` — `localeString`, description: "La frase de la franja oscura."
> - `about` — `localeText`, description: "El texto de presentación de la empresa."
>
> **Query.** Extend the existing `siteSettings` GROQ query to pull all three plus `claim`. Do not add
> a second query.
>
> **Wiring.** Each component reads its field and falls back to the string currently hardcoded there
> when the field is empty. `claim` becomes the hero headline.
>
> **Split the philosophy band from the numbers.** The dark band currently renders only as part of the
> numbers block, so emptying the four number fields removes the band with it. Separate them: a
> `Philosophy` section rendering from `philosophy` alone, on `--color-ink-deep`, at `--text-h2`,
> centred, independent of any numbers. The numbers keep their own section and their own empty-state rule.
>
> **Acceptance**
>
> - All four fields empty → page renders as it does now, no empty sections
> - `philosophy` filled, all four numbers empty → dark band renders with the phrase, no numbers
> - Every field renders on `/es` and `/en`, falling back to Spanish when English is empty

---

## H2 — Hero, three media states

> The hero must work with a video, with a still image, or with neither. Text never sits on the media.
>
> **Structure.** Two stacked bands in one section:
>
> 1. **Media band** — `heroVideo` if present, else `heroImage` if present, else nothing. Around 70svh,
>    full width, `object-cover`.
> 2. **Text band** — the existing `HeroText` with its line reveal, `heroLead` beneath it.
>
> With no video and no image the text band takes the full `min-h-svh` and the hero looks as it does
> today. Do not change the typography or the reveal.
>
> **Video**, when `heroVideo` is set: `autoPlay muted loop playsInline preload="metadata"`,
> `aria-hidden`, `tabIndex={-1}`, poster from `heroImage` when one exists. Omit the `<video>` entirely
> when `useReducedMotion()` is true and render the image instead. Fade in on `canplay`.
>
> **The no-media state gets the dot.** A single filled circle in `--color-jb-500` beside the headline,
> baseline-aligned with the last line on desktop, above the first line on mobile, sized to roughly the
> cap height of the display type.
>
> **Acceptance**
>
> - No media → as today, plus the dot
> - Image only → image band above, text below, no layout shift
> - Video → plays silently and loops; with Reduce Motion on, no `<video>` in the DOM
> - The `<h1>` is in the markup in all three states
> - Nothing overlaps the media from 375px up

---

## H3 — Pillar columns

> The three pillar columns currently read as misaligned rather than deliberately staggered: three
> heading sizes at three heights, with dividers of three different lengths.
>
> Give all three pillar names the same type size. Replace the current offsets with one deliberate
> stagger — column 1 at the baseline, column 2 dropped by `4rem`, column 3 back at the baseline — and
> make both dividers run the full height of the tallest column. Collapse the stagger to zero below `md`.
>
> **Acceptance:** the three headings share a size; the stagger is visibly intentional; the dividers
> match; at 375px the columns stack with no offset.

---

## P1 — Cómo trabajamos

> Add a numbered process section between "Qué hacemos" and "Experiencias".
>
> **Schema.** `processStep` object type in `src/sanity/schemaTypes/objects/`: `title` (`localeString`,
> required), `body` (`localeText`, required). Preview shows the Spanish title.
>
> Add `process` to `siteSettings`: array of `processStep`, `Rule.max(8)`.
>
> **Component.** `src/components/sections/Process.tsx`. One row per step: number in `--color-jb-600`
> at display scale, title in Clash Display, body in Satoshi. Number in a narrow left column on
> desktop, above the title on mobile. Rows wrapped in `Reveal` with `stagger`. `Section` with
> `tone="paper"`. Renders nothing if `process` is empty.
>
> **Query.** Extend the existing `siteSettings` query. Do not add a second one.
>
> **Acceptance**
>
> - Empty `process` → no section, no empty padding
> - Six steps render without the numbers wrapping or the grid overflowing at 375px
> - A step missing its English title falls back to Spanish

---

## P2 — Founder block

> One person now, built so it becomes the team section later without a rewrite.
>
> **Schema.** `teamMember` document type in `src/sanity/schemaTypes/documents/`:
>
> - `name` — string, required
> - `role` — `localeString`, required
> - `bio` — `localeText`, optional
> - `photo` — image, hotspot enabled, optional
> - `order` — number
> - `consentGranted` — boolean, defaults to **false**, description: "Only tick this once the person has
>   confirmed in writing that we may publish their name and photo. Without it they will not appear on
>   the website."
>
> **Gating.** Filter on `consentGranted == true` **in the GROQ query**, exactly as `permissionGranted`
> is handled for projects. Never filter in the component.
>
> **Component.** `src/components/sections/People.tsx`, two layouts off the same data:
>
> - **One member** — portrait left at about a third of the width, name, role and bio right. Reads as a
>   founder introduction, not a team of one. Renders cleanly with no photo.
> - **Two or more** — grid of square portraits, name and role beneath; three columns desktop, two
>   tablet, one mobile.
>
> `Section` with `tone="alt"`. `Reveal` with `stagger`. Nothing if no members come back.
>
> **Acceptance**
>
> - `consentGranted` false → absent from the query result, verified in the Vision tab
> - One consented member → founder layout; three → grid
> - No photo → name, role and bio render without a broken image box

---

## P3 — Pre-launch cleanup

> One diff, read carefully.
>
> 1. **Delete the seeded placeholder clients.** Grupo Maresme, Aurora Brands, Nordia, Casal & Vidal,
>    Península, Lumen Group — invented, and carrying `permissionGranted: true`. Remove the documents
>    and remove them from `scripts/seed.ts` so a future seed cannot restore them.
> 2. **Hide the Experiencias section** while it has no projects — same empty-state rule as the others.
> 3. **Confirm the press quote section renders nothing** with `Cita` empty.
> 4. **Registry data** into the legal page where `[PENDIENTE]` stands, with the correct Registro Mercantil.
> 5. **Gate off for launch:** `SITE_GATE` unset, `NEXT_PUBLIC_SITE_LIVE=true`. Leave the `/gate` route
>    and the `bv_preview` branch in the code; just stop them triggering.
> 6. **`noindex`** in the root layout metadata, not in `robots.txt`, so it travels with the pages. Note
>    in the commit message that it has to come off.
> 7. **Form end to end on production** — submit, confirm the contact lands in HubSpot and the
>    notification reaches both addresses.
>
> **Acceptance**
>
> - Production build with empty projects, empty press quote and one team member renders cleanly, no
>   empty sections, no console errors
> - `curl -s https://www.b-events.es | grep -i noindex` returns the meta tag
> - No invented client name anywhere in the dataset or in `seed.ts`

---

## Studio values

Copy for `claim`, `heroLead`, `philosophy`, `about`, the six process steps and Barbara's bio all come
from **Textos de la web**. The values below are not in that doc.

### Services

Delete **Viajes de incentivo**. Nothing supports it, and it is the one a client might ask about.

| Pilar | Servicios |
| --- | --- |
| Imagine | Concepto y creatividad · Diseño de experiencia · Búsqueda de espacios |
| Build | Producción audiovisual · Arquitectura efímera · Iluminación y sonido · Mobiliario · Photomatón · Catering y proveedores |
| Live | Gestión integral del evento · Coordinación el día del evento · Cierre y desmontaje |

The three event types — Eventos corporativos, Experiencias de marca, Celebraciones de empresa — move
out of the pillars and into the section intro above them. They are categories of event, not stages of
work, which is why they never sat right under Imagine or Live.

### Default Seo

| Campo | Valor |
| --- | --- |
| Título ES | B Events · Agencia de eventos corporativos en Barcelona |
| Título EN | B Events · Corporate event agency in Barcelona |
| Descripción ES | Agencia de eventos corporativos y de marca en Barcelona. Convenciones, presentaciones, experiencias de marca y celebraciones de empresa. |
| Descripción EN | Corporate and brand event agency in Barcelona. Conventions, product launches, brand experiences and company celebrations. |
| Imagen para compartir | Logo centred on `--color-paper`, 1200 × 630 |

### Leave empty

Años de experiencia · Eventos realizados · Asistentes en total · Países · Cita de prensa and all its
fields.
