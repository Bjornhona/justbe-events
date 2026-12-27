/**
 * The sections of the single-page site that the menu points at, in page order.
 *
 * `id` is the fragment and stays Spanish in both languages: a fragment is not a
 * route, it never appears in hreflang, and localising it would mean the same
 * section had two identities to keep in sync. Only the visible label is
 * translated — `key` is the lookup in the `Sections` namespace.
 *
 * The section elements themselves must carry these ids, and `globals.css` gives
 * every `section[id]` a `scroll-margin-top` so the fixed header does not sit on
 * top of the heading when an anchor is followed.
 *
 * ── THE MENU READS THE SECTIONS' OWN TITLES ────────────────────────────────
 * `key` names a string in `Sections`, which is the same string the band itself
 * renders through `Section`'s `heading`. The menu therefore cannot drift from
 * the page: a visitor reads "Cómo trabajamos" in the header and lands on a band
 * titled "Cómo trabajamos", and renaming a section renames its link.
 *
 * There used to be a parallel `Nav.services` / `Nav.projects` / `Nav.contact`,
 * on the argument that a menu label is a short noun and a section title is
 * allowed to be a sentence. That argument died when `Contact.heading` —
 * "Cuéntanos tu evento" — moved into the body of the section and `Sections.
 * contact` became the plain "Contacto": all five titles are now short nouns
 * already, so the second catalogue was five strings that had to agree with five
 * other strings and no longer differed from any of them. Those three `Nav` keys
 * are deleted. If a label ever does need to differ from its title, it needs a
 * key of its own and a comment saying which one is the exception — not a second
 * copy of all five.
 *
 * ── WHICH SECTIONS ARE NOT HERE ────────────────────────────────────────────
 * `Hero`, `Philosophy`, `Numbers`, `Forbes`, `People` and `BrandBand` carry no
 * menu entry. The first is the top of the page, the middle three are bands
 * without titles or without a name worth navigating to, and `People` is
 * deliberately not a target: "Quiénes somos" titles `Positioning`, not the
 * founder's portrait — see the note in `Positioning`. `BrandBand` is the same
 * case as `Philosophy`: one phrase, no title, nothing to arrive at.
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
