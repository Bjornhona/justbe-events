import {defineType, defineField} from 'sanity'

/**
 * Un paso de "Cómo trabajamos". Vive solo dentro de `siteSettings.process`:
 * son los pasos de UN proceso, en orden, no fichas sueltas que tengan sentido
 * por separado — por eso es un objeto dentro del array y no un documento.
 *
 * Los dos campos son obligatorios porque un paso a medias no se puede
 * publicar: un número con un título y sin texto deja un hueco en la fila, y un
 * texto sin título deja la fila sin encabezado. Si un paso no está listo,
 * bórralo del array; la web no muestra la sección hasta que haya alguno.
 */
export const processStep = defineType({
  name: 'processStep',
  title: 'Paso del proceso',
  type: 'object',
  fields: [
    defineField({
      name: 'title',
      title: 'Título',
      type: 'localeString',
      description: 'Dos o tres palabras. Es lo que va junto al número.',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'body',
      title: 'Texto',
      type: 'localeText',
      description: 'Una o dos frases explicando qué pasa en este paso.',
      validation: (Rule) => Rule.required(),
    }),
  ],
  preview: {
    // El español, como en el resto del esquema: es el idioma en el que Barbara
    // escribe, y el inglés llega después. Un paso recién creado aparecería sin
    // nombre en la lista si se leyera `title.en`.
    select: {title: 'title.es'},
    prepare: ({title}) => ({title: title || 'Paso sin título'}),
  },
})
