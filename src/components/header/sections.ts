/**
 * The sections of the single-page site that the menu points at, in page order.
 *
 * `id` is the fragment and stays Spanish in both languages: a fragment is not a
 * route, it never appears in hreflang, and localising it would mean the same
 * section had two identities to keep in sync. Only the visible label is
 * translated — `key` is the lookup, in both the `Menu` and `Sections`
 * namespaces.
 *
 * The section elements themselves must carry these ids, and `globals.css` gives
 * every `section[id]` a `scroll-margin-top` so the fixed header does not sit on
 * top of the heading when an anchor is followed.
 *
 * ── THE MENU HAS ITS OWN LABELS AGAIN, AND WHY THAT IS NOT A REGRESSION ────
 * `key` names a string in BOTH catalogues. `Menu` is what the header and the
 * mobile overlay render; `Sections` is what the band itself renders through
 * `Section`'s `heading`. They are deliberately different strings.
 *
 * This file used to argue the opposite, and the argument was right at the time:
 * a parallel `Nav.*` catalogue had shrunk to strings that had to agree with the
 * titles and no longer differed from any of them, so it was deleted and the
 * menu read the titles directly. What has changed is that the menu is no longer
 * the same typographic object as a section title. It is 12px, uppercase and
 * tracked 0.18em — see `MENU_LABEL_CLASS` below — and at that size "Cómo
 * trabajamos" is fifteen tracked characters where "Proceso" is seven. The
 * labels are short because the TYPE is small, which is a reason to differ that
 * the old pairing never had.
 *
 * The cost is the one the old comment named: five strings that can drift from
 * five others. It is accepted rather than overlooked, and what makes it
 * acceptable is that they are not required to agree — nobody has to keep
 * "Nosotros" in step with "Quiénes somos", because the two answer different
 * questions. What must stay in step is the KEY SET: a `key` here with no entry
 * in `Menu` is a missing-message error at render, which is the right failure.
 *
 * So a visitor reads "Nosotros" in the header and lands on a band titled
 * "Quiénes somos". That is intended — the menu names the destination, the band
 * titles the content.
 *
 * ── WHICH SECTIONS ARE NOT HERE ────────────────────────────────────────────
 * `Hero`, `MovingBand`, `Numbers`, `Forbes`, `People` and `BrandBand` carry no
 * menu entry. The first is the top of the page, the middle three are bands
 * without titles or without a name worth navigating to, and `People` is
 * deliberately not a target: "Quiénes somos" titles `Positioning`, not the
 * founder's portrait — see the note in `Positioning`. `BrandBand` is the same
 * case as `MovingBand`: one phrase, no title, nothing to arrive at.
 *
 * ── TWO OF THE FIVE ARE CONDITIONAL ────────────────────────────────────────
 * `proceso` and `section-projects` remove themselves when the dataset is empty,
 * and a menu entry pointing at a section that is not in the page is a link that
 * scrolls nowhere. `Header` filters this list against what will actually
 * render; the predicates it asks are the sections' own. See `Header`.
 */
export const SECTIONS = [
  { id: 'posicionamiento', key: 'about' },
  { id: 'section-services', key: 'services' },
  { id: 'proceso', key: 'process' },
  { id: 'section-projects', key: 'projects' },
  { id: 'section-contact', key: 'contact' },
] as const

export type SectionKey = (typeof SECTIONS)[number]['key']

/**
 * THE DESKTOP MENU'S TYPE, SET ONCE.
 *
 * 12px Satoshi at 400, uppercased in CSS, tracked 0.18em. Three of those four
 * are worth a sentence each.
 *
 * `uppercase` rather than capitals in the catalogue, and this is not a style
 * preference: a label typed as "NOSOTROS" is announced letter by letter by some
 * screen readers, cannot be lowercased back for another context, and would put
 * the Spanish and English catalogues in the business of shouting. The strings
 * in `messages/*.json` stay sentence case and CSS does the shouting.
 *
 * `tracking-[0.18em]` is an arbitrary value because Tailwind's widest preset is
 * 0.1em — not close enough to be worth rounding to. Letterspacing is what makes
 * small capitals legible: at 12px the counters are tiny, and without the extra
 * air the five labels read as five blocks rather than five words.
 *
 * Weight 400 is the page's body weight, so the menu is quieter than the
 * `font-medium` it replaces. That is the intent — the header is navigation, not
 * content — and it is also why the size could come down without the row
 * becoming hard to read.
 *
 * ── IT IS SHARED WITH THE LOCALE SWITCHER ─────────────────────────────────
 * `LocaleSwitcher` renders ES / EN in this same style, so the row is one type
 * size from end to end rather than five labels in one and two in another. That
 * is the whole reason this is a constant and not two copies: the switcher is a
 * client component and the header is a server one, so they cannot share through
 * either of their own modules — this file has no component in it and both can
 * import it.
 *
 * The MOBILE overlay deliberately does NOT use this. It renders the same short
 * labels at `text-3xl`, because there the menu IS the page and the type should
 * be. See `Header`.
 *
 * CONTRAST. The labels inherit `currentColor` from `HeaderShell`, which is
 * `text-ink` on paper and `text-paper dark:text-ink` over the hero photograph.
 * 12px is below the 24px large-text threshold, so the bar is 4.5:1 — the same
 * bar the 14px it replaces had to clear, measured over the same two grounds.
 */
export const MENU_LABEL_CLASS =
  'font-sans text-xs font-normal tracking-[0.18em] uppercase'
