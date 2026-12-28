import {defineType, defineField, type FileValue, type ImageValue} from 'sanity'

/** Marca una cifra como provisional mientras siga sembrada por el script. */
const PENDING = 'Pendiente de confirmar.'

// Singleton. Everything that appears in the header, footer and legal notice
// lives here so nothing legally significant is hardcoded in the repo.
export const siteSettings = defineType({
  name: 'siteSettings',
  title: 'Configuración del sitio',
  type: 'document',
  groups: [
    {name: 'brand', title: 'Marca', default: true},
    {name: 'process', title: 'Cómo trabajamos'},
    {name: 'numbers', title: 'Cifras'},
    {name: 'clients', title: 'Clientes'},
    {name: 'press', title: 'Prensa'},
    {name: 'contact', title: 'Contacto'},
    {name: 'legal', title: 'Datos fiscales'},
    {name: 'meta', title: 'SEO'},
  ],
  fields: [
    defineField({name: 'brandName', title: 'Nombre comercial', type: 'string', group: 'brand', initialValue: 'B Events'}),
    defineField({
      name: 'tagline',
      title: 'Claim',
      type: 'localeString',
      group: 'brand',
      description:
        'El titular de la portada. Rodea con asteriscos la palabra que quieras destacar: aunque parezca *imposible*. Sale en cursiva y en turquesa. Una sola palabra, o dos; el resto, normal.',
      initialValue: {en: 'No matter when, no matter where, just matters who and why'},
    }),

    // --- la cabecera nueva ---
    // Los tres campos de N3b. Cada uno es opcional y cada uno tiene un sitio al
    // que volver si se deja vacío, para que la web publicada no cambie sola el
    // día que se añaden: `heroHeadline` cae en `tagline`, `heroIntro` cae en
    // `heroLead`, y `heroLabel` sencillamente no se dibuja. Ese es todo el
    // motivo de que sean campos nuevos en vez de un cambio en los de siempre.
    defineField({
      name: 'heroLabel',
      title: 'Cabecera: línea superior',
      type: 'localeString',
      group: 'brand',
      description:
        'La línea pequeña en mayúsculas, encima del titular. Vacía, no aparece.',
    }),
    defineField({
      name: 'heroHeadline',
      title: 'Cabecera: titular',
      type: 'localeString',
      group: 'brand',
      description:
        'El titular de la portada, en tres líneas. Los asteriscos deciden dónde cortan: lo que va entre *asteriscos* es la línea del medio, en cursiva y turquesa, y en pantalla grande entra un poco más a la derecha. Ejemplo: Los sueños *no tienen límites.* We make it happen. Vacío, se usa el Claim.',
    }),
    defineField({
      name: 'heroIntro',
      title: 'Cabecera: texto inferior',
      type: 'localeString',
      group: 'brand',
      description:
        'El texto pequeño bajo la línea fina, a la izquierda del botón. Vacío, se usa la Línea bajo el titular.',
    }),

    // --- textos de portada ---
    // Los tres venían escritos en el código. Ahora se editan aquí, y mientras
    // estén vacíos la web sigue mostrando el texto que ya tenía — salvo
    // `philosophy`, que no tenía ninguno: vacío, la franja oscura no aparece.
    defineField({
      name: 'heroLead',
      title: 'Línea bajo el titular',
      type: 'localeString',
      group: 'brand',
      description:
        'La línea pequeña bajo el titular. Solo se usa si "Cabecera: texto inferior" está vacío.',
    }),
    defineField({
      name: 'philosophy',
      title: 'Filosofía',
      type: 'localeString',
      group: 'brand',
      description:
        'La frase de la franja oscura. Los asteriscos funcionan igual que en el Claim: *una palabra* sale en cursiva y en turquesa.',
    }),
    // La franja turquesa, encima del formulario. Misma regla que `philosophy`
    // y que todas las demás franjas: nunca estuvo escrita en el código, así que
    // no hay texto al que volver — vacía, la franja no aparece.
    defineField({
      name: 'brandBand',
      title: 'Franja de marca',
      type: 'localeString',
      group: 'brand',
      description:
        'La frase sobre fondo turquesa, encima del formulario. Los asteriscos funcionan igual que en el Claim, pero aquí *una palabra* sale solo en cursiva: sobre el turquesa no hay otro turquesa que destaque. Vacía, la franja no aparece.',
    }),
    defineField({
      name: 'about',
      title: 'Presentación',
      type: 'localeText',
      group: 'brand',
      description: 'El texto de presentación de la empresa.',
    }),
    defineField({
      name: 'aboutImage',
      title: 'Imagen de presentación',
      type: 'image',
      group: 'brand',
      options: {hotspot: true},
      description: 'Opcional. Aparece junto al texto de presentación.',
    }),

    // El tema con el que carga la web. No es una preferencia del visitante
    // —esa se guarda en su navegador y manda sobre esta— sino el punto de
    // partida: lo que ve quien entra por primera vez.
    defineField({
      name: 'defaultTheme',
      title: 'Tema por defecto',
      type: 'string',
      group: 'brand',
      options: {
        list: [
          {title: 'Claro', value: 'claro'},
          {title: 'Oscuro', value: 'oscuro'},
        ],
        layout: 'radio',
      },
      initialValue: 'oscuro',
      description:
        'El tema con el que se abre la web. Cada visitante puede cambiarlo, y su elección se recuerda en su navegador.',
    }),

    defineField({name: 'heroImage', title: 'Imagen de cabecera', type: 'image', group: 'brand', options: {hotspot: true}}),

    // Lo oscura que queda la capa que va sobre la foto de cabecera para que el
    // texto se lea. Va pegado a la foto porque solo se entiende mirándola:
    // quien sube una imagen clara es quien necesita este campo.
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
      title: 'Oscurecer la foto',
      type: 'string',
      group: 'brand',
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
        'Si el texto o el menú no se leen bien sobre una foto clara, elige Más o Mucho.',
    }),
    defineField({
      name: 'heroVideo',
      title: 'Vídeo de cabecera',
      type: 'file',
      group: 'brand',
      description: 'Opcional. Cuando exista, sustituye a la imagen de cabecera.',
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

          return 'Sube también una imagen de cabecera: es el póster del vídeo y lo que se ve cuando el navegador tiene el movimiento reducido.'
        }),
    }),

    // --- cómo trabajamos ---
    //
    // El orden del array ES el orden de los pasos, y la numeración de la web
    // sale de ahí: el primero es el 01. No hay campo "número" que se pueda
    // quedar desincronizado — para reordenar, arrastra.
    //
    // El tope son ocho. No es una limitación técnica: un proceso de más de
    // ocho pasos ya no se lee como un proceso, y en portada serían ocho filas
    // a tamaño de titular.
    defineField({
      name: 'process',
      title: 'Cómo trabajamos',
      type: 'array',
      group: 'process',
      description:
        'Los pasos, en orden. La sección no aparece en la web mientras esté vacía.',
      of: [{type: 'processStep'}],
      validation: (Rule) => Rule.max(8),
    }),

    // --- cifras ---
    // Todas opcionales y todas independientes: la web esconde la que esté
    // vacía y no muestra la sección entera si no hay ninguna. Así se puede
    // publicar una cifra en cuanto esté confirmada, sin esperar a las cuatro.
    //
    // Son recuentos: un decimal o un negativo aquí sería un error de tecleo,
    // y se vería en portada a tamaño de titular.
    //
    // Las cuatro llegan sembradas con cifras redondas de relleno para poder
    // montar la sección. `PENDING` es el aviso de que todavía no son reales:
    // cuando confirmes una, corrige el número y borra esa frase, y así se ve
    // de un vistazo cuáles quedan por revisar.
    defineField({name: 'yearsActive', title: 'Años de experiencia', type: 'number', group: 'numbers', description: PENDING, validation: (Rule) => Rule.integer().min(0)}),
    defineField({name: 'eventsDelivered', title: 'Eventos realizados', type: 'number', group: 'numbers', description: PENDING, validation: (Rule) => Rule.integer().min(0)}),
    defineField({name: 'attendeesTotal', title: 'Asistentes en total', type: 'number', group: 'numbers', description: PENDING, validation: (Rule) => Rule.integer().min(0)}),
    defineField({name: 'countriesCount', title: 'Países', type: 'number', group: 'numbers', description: PENDING, validation: (Rule) => Rule.integer().min(0)}),

    // --- clientes ---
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
      title: 'Clientes',
      type: 'array',
      group: 'clients',
      description:
        'Solo se publican los que tengan el permiso activado. El resto puedes dejarlos aquí guardados: no salen en la web.',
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
                'Actívalo SOLO cuando tengas el email de la marca autorizando el uso de su logotipo. Mientras esté desactivado, esta marca no aparece en la web.',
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
              subtitle: granted ? '✅ Publicado' : '🔒 Sin permiso',
              media,
            }),
          },
        },
      ],
    }),

    // --- prensa ---
    defineField({
      name: 'press',
      title: 'Cita de prensa',
      type: 'object',
      group: 'press',
      description:
        'La cita solo aparece en la web si el campo "Cita" tiene texto. Vacíalo para retirar la sección.',
      options: {collapsible: true, collapsed: false},
      fields: [
        defineField({
          name: 'quote',
          title: 'Cita',
          type: 'localeString',
        }),
        defineField({
          name: 'sourceName',
          title: 'Medio',
          type: 'string',
          description: 'Por ejemplo: Forbes España, marzo de 2025.',
        }),
        defineField({
          name: 'sourceUrl',
          title: 'Enlace al artículo',
          type: 'url',
        }),
        defineField({
          name: 'portrait',
          title: 'Retrato',
          type: 'image',
          options: {hotspot: true},
          description: 'Opcional. Sin él la cita ocupa todo el ancho.',
          fields: [
            defineField({
              name: 'alt',
              title: 'Texto alternativo',
              type: 'localeString',
              description:
                'Describe la foto para quien no puede verla. Déjalo vacío si es puramente decorativa.',
            }),
          ],
        }),
      ],
    }),

    defineField({name: 'email', title: 'Email', type: 'string', group: 'contact', initialValue: 'events@b-events.es'}),
    defineField({
      name: 'phone',
      title: 'Teléfono',
      type: 'string',
      group: 'contact',
      description: 'Déjalo vacío si no quieres publicar el número.',
    }),
    defineField({
      name: 'whatsapp',
      title: 'WhatsApp',
      type: 'url',
      group: 'contact',
      description: 'Formato https://wa.me/34XXXXXXXXX',
    }),
    defineField({
      name: 'showPhonePublicly',
      title: 'Mostrar el teléfono en la web',
      type: 'boolean',
      group: 'contact',
      initialValue: false,
    }),

    defineField({name: 'legalName', title: 'Nombre fiscal', type: 'string', group: 'legal', initialValue: 'Barbara Juan Portoles Events SL'}),
    defineField({name: 'nif', title: 'NIF', type: 'string', group: 'legal', initialValue: 'B93941276'}),
    defineField({
      name: 'address',
      title: 'Dirección fiscal',
      type: 'text',
      rows: 3,
      group: 'legal',
      initialValue: 'Paseo de Sant Gervasio 57 bis, 3º 3ª\n08022 Barcelona',
    }),

    defineField({name: 'defaultSeo', type: 'seo', group: 'meta'}),
  ],
  preview: {prepare: () => ({title: 'Configuración del sitio'})},
})
