import {defineType, defineField, type FileValue, type ImageValue} from 'sanity'

/** Marca una cifra como provisional mientras siga sembrada por el script. */
const PENDING = 'Pendiente de confirmar.'

/**
 * Singleton. Everything that appears in the header, footer and legal notice
 * lives here so nothing legally significant is hardcoded in the repo.
 *
 * ── THE GROUPS ARE THE PAGE, TOP TO BOTTOM ────────────────────────────────
 * D2. The tabs are not a taxonomy of the data — they are the order somebody
 * scrolling the site reads it in, so a text can be found by remembering where
 * it sits on the page rather than by remembering what it is called. Every
 * `title` says what the thing IS and every `description` says WHERE it shows
 * up, in Spanish, because Barbara reads these and not this file.
 *
 * "Servicios" and "Proyectos" arrived with D3, which is the rule this document
 * was always going to follow: the content of those two bands lives in the
 * `service` and `project` documents, so a group for either would have opened
 * empty, and the groups went in the moment they had a field of their own. N5
 * filled Servicios out: the list of event types and the text above the three
 * columns both live there now, while the services inside those columns are
 * still `service` documents and still not here.
 *
 * THE NUMBERS MOVE WHEN THE PAGE DOES, and they have twice: up two below Cifras
 * when those two tabs went in, and back down one below Prensa when "Franja azul"
 * came out with the band it named. That is the point of them — they are the
 * reading order of the page, not an index anybody has memorised, and a gap in
 * the sequence would be a tab claiming to be somewhere it is not.
 *
 * ── `all-fields` IS DECLARED, AND LAST ────────────────────────────────────
 * Sanity prepends its own "All fields" tab UNLESS the schema already names a
 * group `all-fields` — see `prepareObjectInputState` in `sanity`, which only
 * adds `ALL_FIELDS_GROUP` when `groups` does not contain that name. Declaring
 * it ourselves is therefore how it moves to the end instead of sitting in front
 * of Cabecera. It stays available because it is the only view that shows a
 * field whose group somebody forgot to set.
 *
 * `default: true` on Cabecera is what the Studio opens on.
 *
 * ── NOTHING STORED HAS EVER BEEN RENAMED ──────────────────────────────────
 * Not one `name` has changed. For as long as two versions of the site ran off
 * one dataset that was the whole rule — a rename here was a field that read as
 * empty on the published one — and the discipline is worth keeping now that
 * they do not: titles, descriptions, order and groups are this document's
 * presentation in the Studio, and the keys underneath are the site's API.
 *
 * FIELDS CAN NOW BE REMOVED, and four have been. `tagline` (the Claim),
 * `heroLead` (the old entradilla) and `philosophy` (the dark band's phrase)
 * were the published hero and the published band, kept here as fallbacks
 * through the changeover and filed in a "Web antigua, no tocar" tab; that tab is
 * gone with them. `brandBand` went with the turquoise band itself, and its tab
 * — "Franja azul" — with it.
 *
 * The data they held is still in the dataset: dropping a field from a schema
 * does not delete what was stored under it. So each of these is reversible by
 * putting the field back, the Studio will offer to strip the orphaned keys the
 * next time somebody edits this document, and anything that must survive should
 * be copied out before that happens.
 */
export const siteSettings = defineType({
  name: 'siteSettings',
  title: 'Configuración del sitio',
  type: 'document',
  groups: [
    {name: 'cabecera', title: '1 · Cabecera', default: true},
    {name: 'movimiento', title: '2 · Texto en movimiento'},
    {name: 'quienesSomos', title: '3 · Quiénes somos'},
    {name: 'servicios', title: '4 · Servicios'},
    {name: 'comoTrabajamos', title: '5 · Cómo trabajamos'},
    {name: 'proyectos', title: '6 · Proyectos'},
    {name: 'cifras', title: '7 · Cifras'},
    {name: 'prensa', title: '8 · Prensa'},
    {name: 'contacto', title: '9 · Contacto'},
    {name: 'legal', title: '10 · Datos legales'},
    {name: 'ajustes', title: '11 · Google y ajustes'},
    {name: 'clientes', title: 'Clientes (todavía no se muestra)'},
    // Reserved name — see the note above. Must stay last.
    {name: 'all-fields', title: 'Todos los campos'},
  ],
  fields: [
    // ── 1 · CABECERA ───────────────────────────────────────────────────────
    // The first screen, in the order the three texts are read down it. The
    // media comes after them because the photograph is the ground they sit on,
    // and "Oscurecer la foto" is pinned directly under the photograph it dims:
    // whoever uploads a bright image is the one who needs that field.
    //
    // Each of the three texts falls back rather than failing: `heroLabel` to
    // nothing at all, and the other two to the copy in `messages/*.json`. They
    // used to fall back to the published site's Claim and entradilla first,
    // which is why they were new fields rather than edits to the old ones —
    // those two are gone now that this design IS the published site. See `Hero`.
    defineField({
      name: 'heroLabel',
      title: 'Línea pequeña, encima del titular',
      type: 'localeString',
      group: 'cabecera',
      description:
        'Lo primero que se lee en la web, en mayúsculas pequeñas y en turquesa, encima del titular. Vacía, no aparece nada. Los asteriscos aquí no hacen nada —se verían tal cual— porque la línea entera ya va en turquesa.',
    }),
    defineField({
      name: 'heroHeadline',
      title: 'Titular grande',
      type: 'localeString',
      group: 'cabecera',
      description:
        'El texto grande de la primera pantalla, en tres líneas. Los asteriscos marcan la línea del medio: lo que va entre *asteriscos* sale en cursiva y en turquesa, y en pantalla grande entra un poco más a la derecha. Lo de antes es la línea de arriba y lo de después, la de abajo. Ejemplo: Los sueños *no tienen límites.* We make it happen.',
    }),
    defineField({
      name: 'heroIntro',
      title: 'Texto pequeño bajo el titular',
      type: 'localeString',
      group: 'cabecera',
      description:
        'Va bajo la línea fina del titular, a la izquierda del botón «Hablemos». Los asteriscos aquí no hacen nada: se verían tal cual.',
    }),
    defineField({
      name: 'heroImage',
      title: 'Foto de la primera pantalla',
      type: 'image',
      group: 'cabecera',
      options: {hotspot: true},
      description:
        'La foto del fondo de la cabecera, a todo el ancho y debajo del menú. Sin foto, la cabecera es solo texto sobre el fondo de la web.',
    }),

    // Lo oscura que queda la capa que va sobre la foto de cabecera para que el
    // texto se lea.
    //
    // Tres opciones y no un número. El valor tiene suelo —por debajo del 50% el
    // titular ya no cumple el contraste sobre una foto clara— y techo —por
    // encima del 70% la foto deja de verse—, y entre medias nadie distingue un
    // 57% de un 58%. Una lista corta se elige mirando la foto; un número se
    // teclea a ciegas.
    //
    // Vacío = Normal, igual que si nunca se hubiera tocado: los documentos
    // publicados antes de que existiera este campo no devuelven nada, y la web
    // tiene que seguir viéndose como se veía. `heroDim`, en `lib/hero.ts`,
    // convierte cualquier valor —vacío, antiguo o inesperado— en uno de los
    // tres.
    defineField({
      name: 'heroImageDim',
      title: 'Oscurecer la foto de la cabecera',
      type: 'string',
      group: 'cabecera',
      options: {
        list: [
          {title: 'Normal (50%)', value: 'normal'},
          {title: 'Más (60%)', value: 'mas'},
          {title: 'Mucho (70%)', value: 'mucho'},
        ],
        layout: 'radio',
      },
      initialValue: 'normal',
      description:
        'Afecta solo a la foto de aquí arriba. Si el texto o el menú no se leen bien sobre una foto clara, elige Más o Mucho.',
    }),
    defineField({
      name: 'heroVideo',
      title: 'Vídeo de la primera pantalla',
      type: 'file',
      group: 'cabecera',
      description:
        'Opcional. Si subes uno, la cabecera cambia de forma: el vídeo ocupa una banda arriba y el texto pasa debajo, sobre el fondo de la web. La foto se usa como imagen de espera mientras carga.',
      options: {accept: 'video/*'},
      // El vídeo no puede ir solo. La imagen es su póster mientras carga, y es
      // lo único que se ve si el navegador pide movimiento reducido: ahí el
      // <video> no llega a existir. Sin imagen, esa visita se encuentra una
      // franja vacía. Se valida aquí, y no en la web, porque es un problema que
      // solo se puede arreglar subiendo algo.
      validation: (Rule) =>
        Rule.custom<FileValue>((video, context) => {
          if (!video?.asset) return true

          const heroImage = context.document?.heroImage as
            | ImageValue
            | undefined
          if (heroImage?.asset) return true

          return 'Sube también una foto de la primera pantalla: es el póster del vídeo y lo que se ve cuando el navegador tiene el movimiento reducido.'
        }),
    }),

    // ── 2 · TEXTO EN MOVIMIENTO ────────────────────────────────────────────
    // One field, and one instruction in it. The band under the hero splits this
    // on its commas and puts a teal star between the words — see `MovingBand`.
    //
    // The description is deliberately one sentence. The field asks for a list
    // and nothing else, so anything more here would be describing the band
    // rather than the thing to type, and this is the group somebody opens to
    // change three words.
    //
    // THERE IS NO FALLBACK. Empty field, no band — the phrase was never
    // hardcoded anywhere, so there is nothing to fall back to. It used to
    // borrow `philosophy` during the changeover; that field is gone.
    defineField({
      name: 'marqueePhrase',
      title: 'Palabras en movimiento',
      type: 'localeString',
      group: 'movimiento',
      description:
        'Palabras separadas por comas. Pasan por la pantalla debajo de la cabecera.',
    }),

    // ── 3 · QUIÉNES SOMOS ──────────────────────────────────────────────────
    // D3's opening sentence goes FIRST in each of the four groups that has one,
    // because that is where it is on the page: between the small title and
    // whatever the band is made of. The four read almost identically and that
    // is the point — one figure, four sections — so the only thing that differs
    // between their descriptions is which title the sentence sits under.
    defineField({
      name: 'aboutOpening',
      title: 'Frase grande de «Quiénes somos»',
      type: 'localeString',
      group: 'quienesSomos',
      description:
        'La frase grande que va al lado del título «Quiénes somos», encima del texto de presentación. Que no pase de tres líneas. Los asteriscos marcan unas palabras: *así* salen en cursiva y en turquesa. Vacía, no aparece nada y la sección se ve como hasta ahora.',
    }),
    defineField({
      name: 'about',
      title: 'Texto de presentación',
      type: 'localeText',
      group: 'quienesSomos',
      description:
        'Los párrafos de la sección «Quiénes somos», la primera con título de la página. Cada salto de línea empieza un párrafo nuevo. Los asteriscos aquí no hacen nada. Si lo dejas vacío, la sección muestra un texto de reserva escrito en el código.',
    }),
    defineField({
      name: 'aboutImage',
      title: 'Foto de «Quiénes somos»',
      type: 'image',
      group: 'quienesSomos',
      options: {hotspot: true},
      description:
        'Opcional. Aparece a la derecha del texto de presentación. Sin ella, el texto ocupa más ancho.',
    }),

    // ── 4 · SERVICIOS ──────────────────────────────────────────────────────
    // Three fields, in the order the band is read down: the opening sentence,
    // then the big list of event types, then the quieter "Qué incluye" block
    // underneath it. The services INSIDE that block are still the `service`
    // documents and are not here.
    //
    // N5 originally planned three pillar photographs for this tab — one each
    // for Imagine, Build and Live, fading in under the pointer. They were never
    // built, and the step that replaced N5 dropped them: the big list is where
    // the section's weight is now, and a photograph per pillar would have put it
    // back in the quiet block at the bottom.
    defineField({
      name: 'servicesOpening',
      title: 'Frase grande de «Servicios»',
      type: 'localeString',
      group: 'servicios',
      description:
        'La frase grande que va al lado del título «Servicios», encima de la lista. Que no pase de tres líneas. Los asteriscos marcan unas palabras: *así* salen en cursiva y en turquesa. Vacía, no aparece nada y la sección se ve como hasta ahora.',
    }),

    // El orden del array ES el orden de las filas, y la numeración 01, 02, 03
    // sale de ahí: la primera es la 01. No hay campo "número" que se pueda
    // quedar desincronizado — para reordenar, arrastra. Mismo trato que los
    // pasos de «Cómo trabajamos».
    defineField({
      name: 'eventTypes',
      title: 'Tipos de evento',
      type: 'array',
      group: 'servicios',
      description:
        'La lista grande de la sección «Servicios»: cada tipo de evento es una fila a todo el ancho, con su número, su nombre en grande y su descripción a la derecha. Para cambiar el orden —y con él la numeración—, arrastra las filas. Vacía, la sección enseña solo el bloque «Qué incluye» de aquí abajo.',
      of: [{type: 'eventType'}],
    }),

    defineField({
      name: 'servicesIncludes',
      title: 'Qué incluye',
      type: 'localeText',
      group: 'servicios',
      description:
        'El texto que presenta el bloque pequeño del final de «Servicios», encima de las tres columnas Imagine, Build y Live. Cada salto de línea empieza un párrafo nuevo. Los asteriscos aquí no hacen nada. Vacío, las tres columnas aparecen igual, sin texto encima.',
    }),

    // ── 5 · CÓMO TRABAJAMOS ────────────────────────────────────────────────
    //
    // El orden del array ES el orden de los pasos, y la numeración de la web
    // sale de ahí: el primero es el 01. No hay campo "número" que se pueda
    // quedar desincronizado — para reordenar, arrastra.
    //
    // El tope son ocho. No es una limitación técnica: un proceso de más de
    // ocho pasos ya no se lee como un proceso, y en portada serían ocho filas
    // a tamaño de titular.
    defineField({
      name: 'processOpening',
      title: 'Frase grande de «Cómo trabajamos»',
      type: 'localeString',
      group: 'comoTrabajamos',
      description:
        'La frase grande que va al lado del título «Cómo trabajamos», encima de los pasos. Que no pase de tres líneas. Los asteriscos marcan unas palabras: *así* salen en cursiva y en turquesa. Vacía, no aparece nada y la sección se ve como hasta ahora.',
    }),
    defineField({
      name: 'process',
      title: 'Pasos de «Cómo trabajamos»',
      type: 'array',
      group: 'comoTrabajamos',
      description:
        'Los pasos de la sección «Cómo trabajamos», en orden. La numeración 01, 02, 03 sale de ese orden: para cambiarla, arrastra los pasos. Ocho como mucho. Vacío, la sección no aparece y su enlace desaparece también del menú.',
      of: [{type: 'processStep'}],
      validation: (Rule) => Rule.max(8),
    }),

    // ── 6 · PROYECTOS ──────────────────────────────────────────────────────
    // The cards are the `project` documents; this tab is the one text about
    // them that is not one of them.
    defineField({
      name: 'projectsOpening',
      title: 'Frase grande de «Proyectos»',
      type: 'localeString',
      group: 'proyectos',
      description:
        'La frase grande que va al lado del título «Proyectos», encima de las fichas. Que no pase de tres líneas. Los asteriscos marcan unas palabras: *así* salen en cursiva y en turquesa. Vacía, no aparece nada y la sección se ve como hasta ahora.',
    }),

    // ── 7 · CIFRAS ─────────────────────────────────────────────────────────
    // Todas opcionales y todas independientes: la web esconde la que esté
    // vacía y no muestra la sección entera si no hay ninguna. Así se puede
    // publicar una cifra en cuanto esté confirmada, sin esperar a las cuatro.
    //
    // Son recuentos: un decimal o un negativo aquí sería un error de tecleo,
    // y se vería en portada a tamaño de titular.
    //
    // `PENDING` es el aviso de que las cifras sembradas por el script todavía
    // no son reales: cuando confirmes una, corrige el número y se queda.
    defineField({
      name: 'yearsActive',
      title: 'Años de experiencia',
      type: 'number',
      group: 'cifras',
      description: `Banda oscura de cifras, debajo de los proyectos. Vacío, esta cifra no se muestra. ${PENDING}`,
      validation: (Rule) => Rule.integer().min(0),
    }),
    defineField({
      name: 'eventsDelivered',
      title: 'Eventos realizados',
      type: 'number',
      group: 'cifras',
      description: `Banda oscura de cifras, debajo de los proyectos. Vacío, esta cifra no se muestra. ${PENDING}`,
      validation: (Rule) => Rule.integer().min(0),
    }),
    defineField({
      name: 'attendeesTotal',
      title: 'Asistentes en total',
      type: 'number',
      group: 'cifras',
      description: `Banda oscura de cifras, debajo de los proyectos. Vacío, esta cifra no se muestra. ${PENDING}`,
      validation: (Rule) => Rule.integer().min(0),
    }),
    defineField({
      name: 'countriesCount',
      title: 'Países',
      type: 'number',
      group: 'cifras',
      description: `Banda oscura de cifras, debajo de los proyectos. Vacías las cuatro, la banda entera no aparece. ${PENDING}`,
      validation: (Rule) => Rule.integer().min(0),
    }),

    // ── 8 · PRENSA ─────────────────────────────────────────────────────────
    defineField({
      name: 'press',
      title: 'Cita de prensa',
      type: 'object',
      group: 'prensa',
      description:
        'La sección de prensa, entre las cifras y la sección de Barbara. Solo aparece si «Cita» tiene texto: vacíala para retirarla de la web.',
      options: {collapsible: true, collapsed: false},
      fields: [
        defineField({
          name: 'quote',
          title: 'Cita',
          type: 'localeString',
          description:
            'El texto entrecomillado. Los asteriscos aquí no hacen nada.',
        }),
        defineField({
          name: 'sourceName',
          title: 'Medio y fecha',
          type: 'string',
          description: 'Debajo de la cita. Por ejemplo: Forbes España, marzo de 2025.',
        }),
        defineField({
          name: 'sourceUrl',
          title: 'Enlace al artículo',
          type: 'url',
          description: 'Pone un enlace «Leer el artículo» bajo la cita.',
        }),
        defineField({
          name: 'portrait',
          title: 'Retrato junto a la cita',
          type: 'image',
          options: {hotspot: true},
          description: 'Opcional. Sin él la cita ocupa todo el ancho.',
          fields: [
            defineField({
              name: 'alt',
              title: 'Texto alternativo',
              type: 'localeString',
              description:
                'Describe la foto para quien no puede verla. No se ve en la página. Déjalo vacío si es puramente decorativa.',
            }),
          ],
        }),
      ],
    }),

    // ── 9 · CONTACTO ───────────────────────────────────────────────────────
    // `showPhonePublicly` sits directly under the number it governs rather than
    // at the end of the group: the switch and the field it gates are one
    // decision, and the gate itself is applied in `siteSettingsQuery` so no
    // component can render the number by forgetting it.
    defineField({
      name: 'email',
      title: 'Email de contacto',
      type: 'string',
      group: 'contacto',
      initialValue: 'events@b-events.es',
      description:
        'Aparece como enlace en la sección «Contacto», junto al formulario, y en el pie de página de todas las páginas.',
    }),
    defineField({
      name: 'phone',
      title: 'Teléfono',
      type: 'string',
      group: 'contacto',
      description:
        'Mismo sitio que el email: sección «Contacto» y pie de página. Solo se publica si activas el interruptor de aquí abajo; mientras esté apagado, el número no sale en la web ni llega al navegador. Déjalo vacío si no quieres publicarlo nunca.',
    }),
    defineField({
      name: 'showPhonePublicly',
      title: 'Mostrar el teléfono en la web',
      type: 'boolean',
      group: 'contacto',
      initialValue: false,
      description:
        'Apagado, el teléfono de aquí arriba no aparece en ningún sitio.',
    }),
    defineField({
      name: 'whatsapp',
      title: 'Enlace de WhatsApp',
      type: 'url',
      group: 'contacto',
      description:
        'Mismo sitio que el email: sección «Contacto» y pie de página. Formato https://wa.me/34XXXXXXXXX. Vacío, no sale el enlace.',
    }),

    // ── 10 · DATOS LEGALES ──────────────────────────────────────────────────
    defineField({
      name: 'legalName',
      title: 'Nombre fiscal de la empresa',
      type: 'string',
      group: 'legal',
      initialValue: 'Barbara Juan Portoles Events SL',
      description:
        'Pie de página, en la línea de datos fiscales, delante del NIF.',
    }),
    defineField({
      name: 'nif',
      title: 'NIF',
      type: 'string',
      group: 'legal',
      initialValue: 'B93941276',
      description:
        'Pie de página, en la misma línea, detrás del nombre fiscal.',
    }),
    defineField({
      name: 'address',
      title: 'Dirección fiscal',
      type: 'text',
      rows: 3,
      group: 'legal',
      initialValue: 'Paseo de Sant Gervasio 57 bis, 3º 3ª\n08022 Barcelona',
      description: 'Pie de página, en la misma línea, al final.',
    }),

    // ── 11 · GOOGLE Y AJUSTES ──────────────────────────────────────────────
    // Nothing in this group is read as copy on the page. Two of the three are
    // settings; the third is what Google and the redes sociales read, and the
    // site does read it now — see `generateMetadata` in app/[locale]/layout.tsx,
    // which falls back to the texts hardcoded there field by field.
    defineField({
      name: 'defaultSeo',
      type: 'seo',
      title: 'Datos para Google y para compartir',
      group: 'ajustes',
      description:
        'Título, descripción e imagen que se ven en Google y al compartir un enlace de la web. No aparecen en la página. Cada idioma se usa en su versión de la web: el castellano en /es y el inglés en /en —y si falta el inglés, sale el castellano—. Un campo vacío usa el texto que trae la web por defecto.',
    }),

    // El tema con el que carga la web. No es una preferencia del visitante
    // —esa se guarda en su navegador y manda sobre esta— sino el punto de
    // partida: lo que ve quien entra por primera vez.
    defineField({
      name: 'defaultTheme',
      title: 'Tema con el que se abre la web',
      type: 'string',
      group: 'ajustes',
      options: {
        list: [
          {title: 'Claro', value: 'claro'},
          {title: 'Oscuro', value: 'oscuro'},
        ],
        layout: 'radio',
      },
      initialValue: 'oscuro',
      description:
        'Claro u oscuro en toda la web. Cada visitante puede cambiarlo con el botón del menú, y su elección se recuerda en su navegador.',
    }),
    defineField({
      name: 'brandName',
      title: 'Nombre comercial',
      type: 'string',
      group: 'ajustes',
      initialValue: 'B Events',
      description:
        'Solo se usa en el aviso de copyright del pie de página: «© 2026 B-Events. Todos los derechos reservados.»',
    }),

    // ── CLIENTES (TODAVÍA NO SE MUESTRA) ───────────────────────────────────
    // A tab of its own, and the only one that is not a part of the page:
    // nothing has ever rendered these, because the logo wall was never built.
    // It is a list somebody is keeping for a section that does not exist yet,
    // and the tab title says so. It used to be told apart from the tab of
    // superseded fields, which has since gone; this is now the one exception to
    // "the tabs are the page", and it earns it by saying out loud that it is
    // not on the page.
    //
    // Mismo modelo de permiso que en `project`, y por el mismo motivo: el
    // logotipo de una marca es suya, y publicarlo sin autorización escrita es
    // justo lo que esta web no puede hacer todavía.
    //
    // La diferencia con `project` es que aquí el permiso esconde la entrada
    // ENTERA, no solo el nombre. Un proyecto sin permiso sigue siendo
    // publicable en anónimo ("una multinacional de alimentación"); un logotipo
    // en anónimo no significa nada. Por eso la consulta filtra el array entero
    // en vez de vaciar campos sueltos — ver `siteSettingsQuery`.
    defineField({
      name: 'clients',
      title: 'Logotipos de clientes',
      type: 'array',
      group: 'clientes',
      description:
        'Ninguna versión de la web muestra estos logotipos todavía, ni esta ni la publicada: es una lista guardada para cuando exista la sección. Puedes seguir apuntando marcas y permisos aquí. El día que se publique, solo saldrán las que tengan el permiso activado.',
      of: [
        {
          type: 'object',
          name: 'clientLogo',
          fields: [
            defineField({
              name: 'name',
              title: 'Nombre de la marca',
              type: 'string',
              validation: (Rule) => Rule.required(),
            }),
            defineField({
              name: 'logo',
              title: 'Logotipo',
              type: 'image',
              description:
                'Preferible en PNG o SVG con fondo transparente.',
            }),
            defineField({
              name: 'permissionGranted',
              title: '¿Tenemos permiso por escrito de la marca?',
              type: 'boolean',
              initialValue: false,
              description:
                'Actívalo SOLO cuando tengas el email de la marca autorizando el uso de su logotipo.',
            }),
            defineField({
              name: 'order',
              title: 'Orden',
              type: 'number',
              validation: (Rule) => Rule.integer(),
            }),
          ],
          preview: {
            select: {
              title: 'name',
              granted: 'permissionGranted',
              media: 'logo',
            },
            // Same 🔒 / ✅ vocabulary as the project preview, so the permission
            // state reads identically wherever it appears in the Studio.
            prepare: ({title, granted, media}) => ({
              title: title || 'Sin nombre',
              subtitle: granted ? '✅ Con permiso' : '🔒 Sin permiso',
              media,
            }),
          },
        },
      ],
    }),
  ],
  preview: {prepare: () => ({title: 'Configuración del sitio'})},
})
