import {defineType, defineField} from 'sanity'

/**
 * Un tipo de evento: una fila de la lista grande de "Servicios". Vive solo
 * dentro de `siteSettings.eventTypes` —son las filas de UNA lista, en orden, no
 * fichas sueltas con sentido propio— por eso es un objeto dentro del array y no
 * un documento, igual que `processStep`.
 *
 * ── NO CONFUNDIR CON EL DESPLEGABLE DEL FORMULARIO ────────────────────────
 * El formulario de contacto tiene su propio "Tipo de evento", y no es este: sus
 * opciones están escritas en el código (`lib/contact.ts`) porque viajan a
 * HubSpot y no pueden cambiar de nombre sin romper lo que ya está guardado
 * allí. Esta lista es lo que se LEE en la página; aquella es lo que se ENVÍA.
 * Cambiar una no cambia la otra, y no tienen por qué coincidir.
 *
 * El nombre es obligatorio y la descripción no. Una fila sin nombre no tiene
 * nada que enseñar —el nombre es el texto grande de la fila—, mientras que una
 * sin descripción es una fila legítima: el nombre solo, con la columna de la
 * derecha vacía. Si una fila no está lista, bórrala del array; con la lista
 * vacía la web enseña únicamente el bloque de "Qué incluye".
 */
export const eventType = defineType({
  name: 'eventType',
  title: 'Tipo de evento',
  type: 'object',
  fields: [
    defineField({
      name: 'name',
      title: 'Nombre',
      type: 'localeString',
      description:
        'Una o dos palabras. Es el texto grande de la fila, así que cuanto más corto, mejor.',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'description',
      title: 'Descripción corta',
      type: 'localeText',
      description:
        'Una o dos frases, a la derecha del nombre. Vacía, la fila enseña solo el nombre.',
    }),
  ],
  preview: {
    // El español, como en el resto del esquema: es el idioma en el que Barbara
    // escribe y el inglés llega después, así que una fila recién creada
    // aparecería sin nombre en la lista si se leyera `name.en`.
    select: {title: 'name.es', subtitle: 'description.es'},
    prepare: ({title, subtitle}) => ({
      title: title || 'Tipo de evento sin nombre',
      subtitle,
    }),
  },
})
