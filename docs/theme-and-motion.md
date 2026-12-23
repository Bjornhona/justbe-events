# Theme and motion

Run in order. **T1 and T2 before any animation** — the motion work references colour tokens, and
changing them afterwards means doing it twice.

One prompt, one reviewable diff, `/clear` between them.

---

## T1 — Dark and light mode

> The site gets two themes. Teal stays the brand colour in both; what changes is the ground and the
> ink on it.
>
> **Tokens.** Keep every existing token name. They are roles, not literal colours — `--color-paper`
> is "the page ground", `--color-ink` is "the type on it" — so the names stay true when the values
> flip. Do not rename anything and do not introduce a parallel set.
>
> In `globals.css`, after the `@theme` block, add a `.dark` block overriding these values:
>
> | Token | Light (unchanged) | Dark |
> | --- | --- | --- |
> | `--color-paper` | `#faf8f5` | `#0b2927` |
> | `--color-paper-alt` | `#f1ede7` | `#0e3330` |
> | `--color-ink` | `#2c2725` | `#f2f5f4` |
> | `--color-ink-body` | `#514c4a` | `#c7d2d0` |
> | `--color-ink-muted` | `#6b6461` | `#8da09d` |
> | `--color-line` | `#e4e0da` | `#1b3b38` |
> | `--color-ink-deep` | `#0b2927` | `#faf8f5` |
>
> **The last row is the interesting one and it is deliberate.** The philosophy band's job is to
> interrupt the page. On a dark ground a dark band does nothing, so in dark mode it inverts: a band
> of light, with `--color-ink-deep`'s text colour inverting with it. Keep the `tone="dark"` name in
> `Section` — the tone is "the interrupting band", not "the dark one" — and add a comment saying so.
>
> **Teal.** `--color-jb-500` is unchanged in both. `--color-jb-700`, which is the link colour on
> light, is too dark on the dark ground: in `.dark`, map the link role to `--color-jb-500`. Check the
> pillar names at `jb-600` and lift them to `jb-500` in dark mode if they muddy.
>
> **The variant.** Tailwind v4: `@custom-variant dark (&:where(.dark, .dark *));` so `dark:` works
> where a component needs a genuine exception. Most should need none — if a component requires more
> than a line of `dark:`, it is reading a literal colour somewhere and should be reading the token.
>
> **No flash.** A blocking inline script in `<head>`, before any paint, that reads `localStorage`
> and falls back to the server-rendered default. Not a `useEffect` — that runs after first paint and
> the page flashes the wrong theme.
>
> **The default is Barbara's.** Add `defaultTheme` to `siteSettings`: a string with options
> `claro` / `oscuro`, defaulting to `oscuro`, title "Tema por defecto", description "El tema con el
> que se abre la web. Cada visitante puede cambiarlo, y su elección se recuerda en su navegador."
> The server renders that class on `<html>`; the inline script overrides it from `localStorage` if
> the visitor has chosen.
>
> **The switch** goes in the header beside ES / EN, same type scale and spacing. An icon, not words —
> the header is already tight in two languages. `aria-label` in both locales, `aria-pressed`
> reflecting state. Writes `localStorage` and toggles the class on `<html>`.
>
> **Acceptance**
>
> - Both themes render every section with no unstyled or invisible text, at 1440 and 375
> - No flash of the wrong theme on hard reload in either mode
> - The philosophy band is dark on light and light on dark, and reads as an interruption in both
> - The contact form's inputs, placeholders, focus rings and the consent checkbox are legible in both
> - The three legal pages are legible in both
> - A visitor's choice survives a reload; a visitor who has never chosen gets `defaultTheme`
> - `prefers-color-scheme` is deliberately ignored — Barbara's default wins until the visitor picks

---

## T2 — The bronze accent

> One warm note against the teal, used in one place only. The point is that it reads as considered,
> not as a second brand colour — if it appears everywhere it competes with the teal and both lose.
>
> **Tokens**, in `@theme`:
>
> ```css
> --color-bronze-500: #b18043;  /* on light */
> --color-bronze-400: #d9ad74;  /* on dark — lifted for contrast */
> ```
>
> The 500 was specified as `#c08f52` and measured 2.72:1 on `--color-paper`, under the 3:1 below.
> `#b18043` is that colour with its OKLCH hue and chroma held (70.4deg / 0.099, against the
> original's 71.0deg / 0.098) and its lightness dropped 7%, which measures 3.28:1. Do not lighten it
> back without re-measuring.
>
> In `.dark`, map the bronze role to `--color-bronze-400`.
>
> **Where it goes, and nowhere else:**
>
> 1. The filled portion of the process thread — see A4.
>
> Do not use it for links, headings, the dot, buttons or borders. If a later section wants warmth,
> that is a decision to make then, not a licence now.
>
> **Acceptance:** bronze appears in exactly that one place; both tokens pass 3:1 contrast against
> their ground in both themes.

---

## A1 — Inertial scroll

> `pnpm add lenis`. A client component mounted once in the root layout.
>
> Default options, `autoRaf` on. Do not add parallax, scroll-linked transforms or a scroll wrapper —
> this is for the feel of the scroll itself, nothing more.
>
> **Reduced motion.** Read `prefers-reduced-motion` and skip initialising entirely. Not a reduced
> duration — no Lenis at all, native scrolling.
>
> **The anchor nav must keep working.** Servicios, Proyectos and Contacto are hash links through
> next-intl's `Link`. Intercept same-page hash navigation and hand it to `lenis.scrollTo(target)`,
> accounting for the fixed header's height. Verify each of the three, in both locales, from the top
> of the page and from the bottom.
>
> **Acceptance**
>
> - Scrolling has weight; no judder at 60fps on a mid-range laptop
> - All three anchor links land with the section heading clear of the header
> - With Reduce Motion on, Lenis is not initialised and anchors jump natively
> - The existing `Reveal` sections still fire — `whileInView` depends on IntersectionObserver and
>   must not be broken by the scroll implementation

---

## A2 — The cursor dot

> The teal dot already in the hero becomes a cursor companion across the whole page. One brand
> element doing more work, rather than a new effect.
>
> A fixed-position client component, `pointer-events-none`, above everything. A filled circle in
> `--color-jb-500`, around 12px, following the pointer through Motion's `useSpring` — stiffness and
> damping tuned so it trails perceptibly, roughly 60–100ms behind, and settles without overshoot.
>
> **States.** Scales to about 2.5× over anything interactive: links, buttons, the project cards, the
> language and theme switches. Use a `data-cursor` attribute rather than a tag selector, so what
> responds is a decision and not a side effect of markup.
>
> Teal in both themes — it reads against both grounds, so no blend mode. Do not use
> `mix-blend-mode`: it makes the colour depend on whatever is behind it, which on a page with
> photographs is unpredictable.
>
> **Not rendered at all** when `prefers-reduced-motion` is set, or on `(hover: none)` — a trailing
> dot on a touch screen is a dot stuck wherever the last tap was. Keep the native cursor visible;
> this sits alongside it.
>
> The hero's existing static dot stays as it is.
>
> **Acceptance**
>
> - Follows with visible lag, no jitter, no overshoot
> - Grows over every `data-cursor` element and returns
> - Absent from the DOM under Reduce Motion and on touch
> - Never blocks a click
> - No layout shift and no scrollbar at any width

---

## A3 — The philosophy band, timed to its punctuation

> *"No vemos problemas. Encontramos soluciones."* is two sentences because two short sentences hit
> harder than one long one. Animate it the same way.
>
> Split the `philosophy` string into sentences on a full stop followed by whitespace. Each arrives
> on its own, about 400ms apart, with the same rise-and-fade the rest of the page uses. A string with
> no internal full stop animates as one block — no error, no empty line.
>
> Under Reduce Motion the whole phrase is simply present.
>
> **Acceptance:** two sentences stagger; a one-sentence value renders normally; a three-sentence
> value staggers three times; nothing breaks on an empty field — the section still doesn't render.

---

## A4 — The thread through the process

> The six steps are numbered down the left. Connect them with a line that fills as the reader scrolls,
> so the section does literally what the copy claims.
>
> A thin vertical line behind the numbers, from the centre of 01 to the centre of the last step.
> Unfilled in `--color-line`; the filled portion in **bronze**, driven by `useScroll` on the section
> with `pathLength` or a scaled `transform`.
>
> Each number lifts from `--color-ink-muted` to `--color-jb-600` as the fill passes it — a short
> transition, not a step.
>
> **Below `md` the line is not rendered.** On a phone the numbers sit above their titles rather than
> beside them, and a vertical thread through a stacked layout connects nothing.
>
> Under Reduce Motion: the line is fully drawn and every number is in its lit state.
>
> **Acceptance**
>
> - The fill tracks the scroll smoothly and reaches the last number as it reaches the viewport centre
> - Numbers light in order and stay lit
> - Nothing renders below `md`
> - Reduce Motion shows the finished state with no animation
> - Works with four steps and with eight, not only with six

---

## A5 — Project cards that respond — dropped

Dropped because the project cards are not links and the detail pages are not being built; revisit if
those pages are added.

> On hover, and on keyboard focus within the card:
>
> - the image scales to 1.03 over 400ms, `overflow-hidden` on its wrapper so it grows inside its box
> - the teal rule above the card redraws left to right in **bronze**, over 300ms
> - the title shifts 4px right
>
> All three on one transition group, eased out, nothing bouncing. The card carries `data-cursor` so
> the cursor dot grows over it.
>
> Transitions only — no layout change, so no reflow. Under Reduce Motion the colour change still
> happens; the scale and the shift do not.
>
> **Acceptance:** all three states fire together on hover and on focus-within; no layout shift; no
> scale or translate under Reduce Motion; touch devices get the focus state, not a stuck hover.

---

## Later, when the content exists

**D9, the client marquee.** The day Lidl, Vodafone, Longines and Perrier give permission. A slow
horizontal scroll of the logos is the most agency-looking thing this page will ever carry. Worth
taking from a registry rather than hand-rolling — a seamless loop is fiddlier than it looks. Magic UI
on 21st.dev builds with Tailwind and Motion, which is already your stack, so it drops in without a
new dependency.

**D8, the numbers count-up.** When Barbara has figures worth stating. Not before — the four fields
are empty on purpose.

**V1, the hero video.** In `docs/hero-video.md`, waiting on the file.

---

## Order and checking

T1 → T2 → A1 → A2 → A3 → A4 → A5. Theme before motion, Lenis before anything scroll-linked.

After T1, walk the whole page in both themes at 1440 and 375 before going further. A token that's
wrong in dark mode is cheap to fix then and expensive once five animations reference it.

Check the whole set once with Reduce Motion on in System Settings. Every prompt above specifies its
reduced state; the only way to know they all hold together is to look.
