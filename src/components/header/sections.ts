/**
 * The sections of the single-page site, in page order.
 *
 * `id` is the fragment and stays Spanish in both languages: a fragment is not a
 * route, it never appears in hreflang, and localising it would mean the same
 * section had two identities to keep in sync. Only the visible label is
 * translated — `key` is the lookup in the `Nav` namespace.
 *
 * The section elements themselves must carry these ids, and `globals.css` gives
 * every `section[id]` a `scroll-margin-top` so the fixed header does not sit on
 * top of the heading when an anchor is followed.
 *
 * ── THE LABELS TRACK THE SECTION TITLES, WITH ONE EXCEPTION ────────────────
 * `Nav.services` and `Nav.projects` are the same strings as `Sections.services`
 * and `Sections.projects` — the menu names the section you land on, so a visitor
 * reads "Qué hacemos" in the header and finds "Qué hacemos" on the band. Change
 * one and change the other.
 *
 * They are NOT one key read twice, because the third one disagrees on purpose:
 * the menu says "Contacto" and the section says "Cuéntanos tu evento". A menu
 * label has to be a short noun in a row of other short nouns; a section title is
 * allowed to be a sentence. So they stay two namespaces that happen to agree
 * twice, rather than a shared key with an override — which would have made the
 * one real difference look like the special case it is not.
 *
 * Only three of the six content sections are in the menu. `posicionamiento`,
 * `proceso` and `equipo` carry titles and ids but are not nav targets.
 */
export const SECTIONS = [
  { id: 'section-services', key: 'services' },
  { id: 'section-projects', key: 'projects' },
  { id: 'section-contact', key: 'contact' },
] as const

export type SectionKey = (typeof SECTIONS)[number]['key']
