/**
 * scripts/seed.ts — fills the CMS with stand-in content.
 *
 *   pnpm seed              additive; safe to re-run
 *   pnpm seed --dry-run    prints what it would write, writes nothing
 *   pnpm seed --force      overwrites; discards Studio edits
 *
 * WHAT SEEDING IS
 * It fills the CMS with realistic stand-in content so you can build and style
 * every section today, without waiting for Barbara's photos and text. When her
 * material arrives it is a content edit in the Studio, not a build task.
 *
 * WHY A SCRIPT AND NOT TYPING IT IN THE STUDIO
 * Ten services × two languages is tedious by hand and you will do it more than
 * once — after a schema change, after a dataset wipe. The script is repeatable
 * and lives in git.
 *
 * WHICH DATASET
 * `production`, and that is deliberate: it is the only dataset this project
 * has. A second one would split the content days before launch and buy little
 * that the write policy below does not already provide. This script is
 * expected to run against production.
 *
 * SAFETY
 * Non-destructive by default. Fixed _ids throughout, documents go in with
 * `createIfNotExists`, and the settings singleton is patched with
 * `setIfMissing` — so a value Barbara has already entered in the Studio always
 * wins, and re-running only fills in what is genuinely absent.
 *
 * `--force` is the one that overwrites: it switches every write to
 * `createOrReplace` and will discard Studio edits without asking. It is for a
 * fresh dataset, or for deliberately resetting one.
 */

import {readFileSync} from 'node:fs'

import {htmlToBlocks, randomKey} from '@portabletext/block-tools'
import {createClient} from '@sanity/client'
import {Schema} from '@sanity/schema'
import {JSDOM} from 'jsdom'
import MarkdownIt from 'markdown-it'

/**
 * `pnpm seed --dry-run` prints what would be written and commits nothing.
 *
 * Worth having on a script whose whole job is createOrReplace: the legal pages
 * are converted from markdown by a hundred lines of parsing, and being able to
 * read the blocks before they overwrite the published policies is the
 * difference between catching a bad conversion and publishing one.
 */
const DRY_RUN = process.argv.includes('--dry-run')

/**
 * `pnpm seed` is now safe to re-run against a dataset Barbara has touched.
 * `pnpm seed --force` restores the old behaviour.
 *
 * WHY THIS EXISTS. Every write used to be `createOrReplace`, which is a
 * first-import tool: running it twice silently discarded anything edited in
 * the Studio in between. That was survivable while the dataset was scaffolding
 * and nobody else was in it. It stops being survivable the moment the seeded
 * content is placeholders that Barbara is expected to correct one at a time —
 * which is exactly what the numbers and the client logos are.
 *
 * So the default is now additive and the destructive path is opt-in:
 *
 *   default    documents use `createIfNotExists`, and the settings singleton
 *              is patched with `setIfMissing`. Nothing already in the dataset
 *              is ever changed — new fields fill in, existing values stand.
 *   --force    `createOrReplace` throughout, as before. For a fresh dataset,
 *              or to deliberately reset one.
 *
 * `setIfMissing` is what makes the default useful rather than merely safe: the
 * singleton always exists, so `createIfNotExists` alone would mean a new field
 * could never be seeded into it.
 */
const FORCE = process.argv.includes('--force')

const required = ['NEXT_PUBLIC_SANITY_PROJECT_ID', 'SANITY_API_WRITE_TOKEN']
if (!DRY_RUN) {
  for (const k of required) {
    if (!process.env[k]) throw new Error(`Missing ${k} — check .env.local`)
  }
}

const client = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || 'dry-run',
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET || 'development',
  apiVersion: process.env.NEXT_PUBLIC_SANITY_API_VERSION || '2026-09-01',
  token: process.env.SANITY_API_WRITE_TOKEN || 'dry-run', // local only — never in Vercel
  useCdn: false,
})

const services = [
  // Imagine · Imaginamos
  ['imagine', 'Concepto y storytelling', 'Concept & storytelling',
   'Cada evento empieza con una idea que se pueda contar en una frase. Ahí es donde empezamos.',
   'Every event starts with an idea you can say in one sentence. That is where we begin.'],
  ['imagine', 'Dirección creativa', 'Creative direction',
   'Una sola visión que atraviesa el espacio, el sonido, la luz y el ritmo de la jornada.',
   'One vision running through the space, the sound, the light and the rhythm of the day.'],
  ['imagine', 'Diseño gráfico y 3D', 'Graphic & 3D design',
   'Ver el evento antes de construirlo, hasta el último detalle.',
   'Seeing the event before it is built, down to the last detail.'],

  // Build · Construimos
  ['build', 'Arquitectura efímera', 'Ephemeral architecture',
   'Espacios que existen durante unos días y se recuerdan durante años.',
   'Spaces that exist for a few days and are remembered for years.'],
  ['build', 'Producción audiovisual', 'Audiovisual production',
   'Pantallas, proyección y contenido, instalados y operados por el mismo equipo.',
   'Screens, projection and content, installed and run by the same team.'],
  ['build', 'Iluminación y sonido', 'Lighting & sound',
   'Lo que hace que una sala llena se sienta llena.',
   'What makes a full room feel full.'],
  ['build', 'Mobiliario', 'Furniture',
   'Construcción y alquiler, medido para el espacio y no al revés.',
   'Built and rented, measured to the space rather than the other way round.'],

  // Live · Vivimos
  ['live', 'Gestión integral del evento', 'Event management',
   'Desde el primer presupuesto hasta el último camión. Un solo interlocutor.',
   'From the first budget to the last truck. One point of contact.'],
  ['live', 'Espacios inmersivos', 'Immersive spaces',
   'El asistente deja de mirar el evento y pasa a estar dentro.',
   'The guest stops watching the event and starts being inside it.'],
  ['live', 'Viajes de incentivo', 'Incentive travel',
   'Programas que la gente cuenta al volver, no solo mientras están.',
   'Programmes people talk about after they get home, not just while they are there.'],
  ['live', 'Servicios de conserjería', 'Concierge services',
   'Atención individual para invitados que están acostumbrados a ella.',
   'Individual attention for guests who are used to it.'],
]

// ---------------------------------------------------------------------------
// NO PROJECTS AND NO CLIENTS ARE SEEDED. Both lists were deleted before launch,
// along with the documents they had created, and this script must not be able
// to put them back — that is the only reason this note exists where they were.
//
// What was here: four placeholder projects, and six client logos under invented
// brand names drawn as SVG wordmarks at seed time. Scaffolding, so the cards
// and the logo strip could be laid out before there was anything real to put in
// them. The layouts exist now, so the scaffolding is only a way for invented
// work to reappear in a dataset.
//
// THE RULE, if either is ever rebuilt. `permissionGranted: true` means "this
// brand has authorised us in writing", so seeding a real company behind a true
// flag publishes a claim the site has not earned — indistinguishable, to a
// reader, from a cleared client. Stored-and-gated is fine: a real name under
// `permissionGranted: false` is kept for Barbara's reference and the site
// renders `anonymousLabel` instead. Published-and-invented is fine.
// Published-and-real is not. If you need filler, invent it; do not reach for a
// familiar name because the layout looks better with one in it.
//
// Both sections now fill from the Studio and hide themselves while they are
// empty — see `Work` and `siteSettingsQuery`.
// ---------------------------------------------------------------------------

/**
 * Round, provisional, and obviously so. Barbara replaces each one as it is
 * confirmed; until then the "Pendiente de confirmar" description on the field
 * in the Studio is what marks them as not yet real.
 *
 * Deliberately not precise: "203 eventos" reads as a counted fact and would be
 * quoted back at her, where 200 reads as the round number it is.
 */
const placeholderNumbers = {
  yearsActive: 15,
  eventsDelivered: 200,
  attendeesTotal: 50000,
  countriesCount: 10,
}

// ---------------------------------------------------------------------------
// Legal pages
//
// The three policies are drafted as markdown in content/legal-{es,en}.md and
// converted here. That direction is deliberate and one-way: the markdown is the
// drafting format, Sanity is where the published text lives. Treat it as a
// first import, not a sync: re-running without `--force` will NOT pick up an
// edit to the markdown once the page exists, and re-running WITH `--force`
// discards whatever Barbara corrected in the Studio. Revising a policy means
// editing the markdown and forcing — check with her before you do.
// ---------------------------------------------------------------------------

/**
 * The `_id` doubles as `slug.current`. The routes fetch by exactly these
 * strings, so they are set explicitly rather than generated from the title —
 * `legalPage.slug` generates from `title.es`, which would produce
 * "1-aviso-legal" and 404 every legal route.
 *
 * Order matches the order of the `## ` sections in both files.
 */
const LEGAL_IDS = ['legal-notice', 'privacy', 'cookies'] as const
type LegalId = (typeof LEGAL_IDS)[number]

/**
 * The default block schema, as shipped. The markdown only ever produces h3,
 * paragraphs, bullet lists and `strong`, all of which `localeBlock` allows, so
 * there is nothing to be gained by compiling the project's own schema here.
 */
const blockContentType = Schema.compile({
  name: 'default',
  types: [{name: 'blockContent', type: 'array', of: [{type: 'block'}]}],
}).get('blockContent')

// `typographer` stays off: it would rewrite quotes and dashes, and this is
// legal text that should reach Sanity character-for-character as drafted.
const md = new MarkdownIt()

const parseHtml = (html: string) => new JSDOM(html).window.document

/**
 * The block shapes this script writes, spelled out rather than borrowed from
 * block-tools' `TypedObject` — that type is just `{_type: string}`, so an object
 * literal carrying `style` or `rows` fails excess-property checking against it.
 * Writing them out also documents exactly what lands in the dataset.
 */
type PtSpan = {_type: 'span'; _key: string; text: string; marks: string[]}

type PtTextBlock = {
  _type: 'block'
  _key: string
  style: string
  markDefs: never[]
  children: PtSpan[]
}

type PtProcessorRow = {
  _type: 'processorRow'
  _key: string
  provider: string
  purpose: string
}

type PtProcessorList = {
  _type: 'processorList'
  _key: string
  rows: PtProcessorRow[]
}

/** Anything that can appear in a legal page body. */
type LegalBlock = PtTextBlock | PtProcessorList | {_type: string}

const span = (text: string, marks: string[] = []): PtSpan => ({
  _type: 'span',
  _key: randomKey(12),
  text,
  marks,
})

const textBlock = (style: string, text: string): PtTextBlock => ({
  _type: 'block',
  _key: randomKey(12),
  style,
  markDefs: [],
  children: [span(text)],
})

/** One `| a | b |` row split into trimmed cells. */
function tableCells(line: string): string[] {
  return line
    .trim()
    .replace(/^\||\|$/g, '')
    .split('|')
    .map((cell) => cell.trim())
}

/** `|---|---|` — the alignment row, which carries no content. */
const isSeparatorRow = (line: string) =>
  tableCells(line).every((cell) => /^:?-+:?$/.test(cell))

/**
 * Splits a section into runs of markdown and runs of table, so the table can be
 * converted structurally while everything around it keeps its position.
 */
function splitOnTables(markdown: string) {
  const parts: {kind: 'markdown' | 'table'; lines: string[]}[] = []

  for (const line of markdown.split('\n')) {
    const kind = line.trimStart().startsWith('|') ? 'table' : 'markdown'
    const last = parts[parts.length - 1]
    if (last && last.kind === kind) last.lines.push(line)
    else parts.push({kind, lines: [line]})
  }

  return parts
}

/**
 * A markdown table → Portable Text.
 *
 * PORTABLE TEXT HAS NO TABLE TYPE, so there are two conversions and which one
 * applies depends on the table.
 *
 * The processor table in the privacy policy becomes a `processorList` object:
 * its two columns are a name and what that provider is used for, the pairing is
 * required by RGPD art. 13.1(e), and flattening it to prose would keep the words
 * and lose the association. Its header row ("Proveedor | Finalidad") is chrome
 * and is dropped.
 *
 * Any other table degrades to heading + paragraph pairs, one pair per row.
 * Today there is no such table in either file — the processor table is the only
 * one — so that branch is a guard against a future edit silently losing content
 * rather than something currently exercised.
 */
function tableToBlocks(lines: string[], docId: LegalId): LegalBlock[] {
  const rows = lines
    .filter((line) => line.trim() !== '')
    .filter((line) => !isSeparatorRow(line))
    .map(tableCells)

  if (rows.length === 0) return []

  const isProcessorTable = docId === 'privacy' && rows[0].length === 2

  if (isProcessorTable) {
    return [
      {
        _type: 'processorList',
        _key: randomKey(12),
        // `slice(1)` drops the header row.
        rows: rows.slice(1).map(([provider, purpose]) => ({
          _type: 'processorRow',
          _key: randomKey(12),
          provider,
          purpose,
        })),
      },
    ]
  }

  return rows.slice(1).flatMap(([head, ...rest]) => [
    textBlock('h3', head),
    textBlock('normal', rest.join(' — ')),
  ])
}

/**
 * One `## ` section of markdown → Portable Text blocks.
 *
 * The trailing "**Última actualización:** [FECHA]" line is removed rather than
 * converted. That placeholder was never meant to be published, and the date is
 * now a real field on the document (`lastUpdated`) which the page renders
 * itself — leaving the line in would print a literal "[FECHA]" under a policy
 * that already shows its date.
 *
 * `[PENDIENTE: …]` and `[PENDING: …]` are deliberately NOT touched. They are
 * genuinely missing data — the Registro Mercantil entry — and must survive to
 * the Studio so that whoever fills them in can find them.
 */
function sectionToBlocks(section: string, docId: LegalId): LegalBlock[] {
  const body = section
    .split('\n')
    .slice(1) // the `## ` heading itself becomes the title
    .join('\n')
    .replace(/^\*\*(Última actualización|Last updated):\*\*.*$/gm, '')
    .replace(/\n---\s*$/, '') // the rule separating this section from the next
    .trim()

  return splitOnTables(body).flatMap((part) => {
    const text = part.lines.join('\n').trim()
    if (text === '') return []

    return part.kind === 'table'
      ? tableToBlocks(part.lines, docId)
      : (htmlToBlocks(md.render(text), blockContentType, {
          parseHtml,
        }) as LegalBlock[])
  })
}

/**
 * Splits a file into its three `## ` sections and returns heading + body for
 * each. Anything before the first `## ` — the "Borrador para revisión" note —
 * is dropped, which is correct: it is a message to us, not to a visitor.
 */
function readLegalFile(path: string) {
  const sections = readFileSync(path, 'utf8').split(/^## /m).slice(1)

  if (sections.length !== LEGAL_IDS.length) {
    throw new Error(
      `${path}: expected ${LEGAL_IDS.length} "## " sections, found ${sections.length}`,
    )
  }

  return sections.map((section, i) => ({
    // "1. Aviso legal" → "Aviso legal". The number orders the sections inside
    // the drafting file; on a page of its own it is meaningless.
    title: section.split('\n')[0].trim().replace(/^\d+\.\s*/, ''),
    blocks: sectionToBlocks(section, LEGAL_IDS[i]),
  }))
}

/** The three documents, built but not written — see `--dry-run`. */
function buildLegalDocs() {
  const es = readLegalFile('content/legal-es.md')
  const en = readLegalFile('content/legal-en.md')

  const today = new Date().toISOString().slice(0, 10)

  return LEGAL_IDS.map((id, i) => ({
    _id: id,
    _type: 'legalPage',
    title: {es: es[i].title, en: en[i].title},
    slug: {_type: 'slug', current: id},
    body: {es: es[i].blocks, en: en[i].blocks},
    lastUpdated: today,
  }))
}

function seedLegal(tx: ReturnType<typeof client.transaction>) {
  const docs = buildLegalDocs()
  docs.forEach((doc) => write(tx, doc))
  return docs.length
}

/**
 * The one place the `--force` decision is made, so no call site can forget it.
 * Without `--force` an existing document is left exactly as it is; with it, the
 * document is replaced wholesale.
 */
function write(
  tx: ReturnType<typeof client.transaction>,
  doc: {_id: string; _type: string} & Record<string, unknown>,
) {
  return FORCE ? tx.createOrReplace(doc) : tx.createIfNotExists(doc)
}

/** The settings singleton, built but not written. */
function buildSettingsDoc() {
  return {
    _id: 'siteSettings',
    _type: 'siteSettings',
    brandName: 'B Events',
    tagline: {
      en: 'B Events is a event management company that specializes in creating and managing events for businesses and organizations.',
      es: 'B Events es una empresa de gestión de eventos que se especializa en crear y gestionar eventos para empresas y organizaciones.',
    },
    email: 'events@b-events.es',
    showPhonePublicly: false,
    legalName: 'Barbara Juan Portoles Events SL',
    nif: 'B93941276',
    address: 'Paseo de Sant Gervasio 57 bis, 3º 3ª\n08022 Barcelona',
    ...placeholderNumbers,
  }
}

async function seed() {
  if (DRY_RUN) {
    const verb = FORCE ? 'createOrReplace' : 'createIfNotExists'

    console.log(`MODE: ${FORCE ? '--force (OVERWRITES)' : 'default (additive)'}`)
    console.log(
      `dataset: ${process.env.NEXT_PUBLIC_SANITY_DATASET || 'development'}\n`,
    )

    console.log(
      `siteSettings — ${
        FORCE
          ? 'createOrReplace (every field below overwritten)'
          : 'createIfNotExists + patch().setIfMissing() (existing values kept)'
      }`,
    )
    console.log(JSON.stringify(buildSettingsDoc(), null, 2))

    console.log(`\n${services.length} services — ${verb}, _id service-0..${services.length - 1}`)
    console.log(`\n${LEGAL_IDS.length} legal pages — ${verb}`)
    console.log(JSON.stringify(buildLegalDocs(), null, 2))

    console.error('\n--dry-run: nothing was written.')
    return
  }

  const tx = client.transaction()

  const settingsDoc = buildSettingsDoc()

  if (FORCE) {
    tx.createOrReplace(settingsDoc)
  } else {
    // The singleton already exists in every dataset that has been seeded once,
    // so `createIfNotExists` alone would never deliver the new fields. Create
    // it if it is genuinely absent, then fill in only what is missing — a
    // figure Barbara has already corrected keeps her value.
    const {_id, _type, ...values} = settingsDoc
    tx.createIfNotExists({_id, _type})
    tx.patch(_id, (p) => p.setIfMissing(values))
  }

  services.forEach(([pillar, esTitle, enTitle, esDesc, enDesc], i) => {
    write(tx, {
      _id: `service-${i}`,
      _type: 'service',
      pillar,
      title: {es: esTitle, en: enTitle},
      description: {es: esDesc, en: enDesc},
      order: i,
    })
  })

  const legalCount = seedLegal(tx)

  await tx.commit()
  console.log(
    `Seeded: settings, ${services.length} services, ${legalCount} legal pages`,
  )
  console.log(
    FORCE
      ? 'Ran with --force: existing documents were REPLACED.'
      : 'Existing documents and field values were left untouched. Use --force to replace them.',
  )
  console.log('Projects and clients are not seeded — add them in the Studio.')
}

seed().catch((e) => {
  console.error(e)
  process.exit(1)
})
