import { getTranslations } from 'next-intl/server'

import ContactForm from '@/components/ContactForm'
import Reveal from '@/components/Reveal'
import Section, { type LightTone } from '@/components/Section'
import { client } from '@/sanity/lib/client'
import {
  siteSettingsQuery,
  type SiteSettingsQueryResult,
} from '@/sanity/lib/queries'

const LINK_CLASS =
  'underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-jb-700'

/**
 * Server Component. The end of the page and the point of it — `contact` is
 * where the hero's call to action lands, so the id has to match `SECTIONS`.
 *
 * The direct details sit beside the form rather than replacing it: a form is
 * easier for someone briefing an event, and an address is easier for someone
 * who already knows what they want to say. Neither is the fallback for the
 * other, which is why both are always on screen.
 *
 * ── THE HEADING MOVED, IT WAS NOT ADDED ───────────────────────────────────
 * "Cuéntanos tu evento" was an <h2> at `--text-h2` in this file. It is now the
 * `heading` every section passes to `Section`, in the label style they all
 * share — so the string is the same string and the page has one title style
 * rather than five labels and one display heading. The catalogue key moved with
 * it: `Contact.heading` is gone and `Sections.contact` is where it lives.
 */
export default async function Contact({ tone }: { tone: LightTone }) {
  const [t, tSections, settings] = await Promise.all([
    getTranslations('Contact'),
    getTranslations('Sections'),
    // Matches Footer and Pillars: plain `client.fetch` with `revalidate`,
    // because `sanityFetch` needs <SanityLive /> mounted in the layout and it
    // is not.
    client.fetch<SiteSettingsQueryResult>(
      siteSettingsQuery,
      {},
      { next: { revalidate: 300 } },
    ),
  ])

  // The query already returns null unless the flag is on, so this cannot leak
  // Barbara's mobile on its own. It is repeated here for the same reason the
  // footer repeats it: the rule should be readable where the number is printed,
  // not only in the GROQ.
  const phone = settings?.showPhonePublicly ? settings.phone : null

  return (
    <Section id="section-contact" tone={tone} heading={tSections('contact')}>
      <Reveal>
        <h2 className="font-display text-h2 text-jb-600">
          {t('heading')}
        </h2>
        {/* No `mt-12` any more: the gap under the title is `SectionHeading`'s,
            so leaving it here would have counted it twice. */}
        {/* Capped at the old container width: a form does not get wider. */}
        <div className="mt-12 grid max-w-6xl gap-12 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] md:gap-16">
          <div>
            {/* Owns this column; the details beside it are deliberately not
                part of it. The only Client Component on the page — it posts to
                /api/contact and loads no third-party script. */}
            <ContactForm />
          </div>

          <div>
            <h3 className="text-small text-ink-muted font-semibold tracking-widest uppercase">
              {t('directHeading')}
            </h3>

            {/* Every entry is optional, because the singleton can be — and is —
                half-filled. The list renders whatever is there. */}
            <ul className="text-body text-ink-body mt-4 flex flex-col gap-2">
              {settings?.email && (
                <li>
                  <a
                    href={`mailto:${settings.email}`}
                    data-cursor=""
                    className={LINK_CLASS}
                  >
                    {settings.email}
                  </a>
                </li>
              )}

              {settings?.whatsapp && (
                <li>
                  <a
                    href={settings.whatsapp}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-cursor=""
                    className={LINK_CLASS}
                  >
                    {t('whatsappLabel')}
                  </a>
                </li>
              )}

              {phone && (
                <li>
                  {/* `tel:` will not tolerate the spaces the number is written
                      with in the Studio, so strip them from the href only. */}
                  <a
                    href={`tel:${phone.replace(/\s+/g, '')}`}
                    data-cursor=""
                    className={LINK_CLASS}
                  >
                    {phone}
                  </a>
                </li>
              )}
            </ul>
          </div>
        </div>
      </Reveal>
    </Section>
  )
}
