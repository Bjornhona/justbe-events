import {defineType, defineField} from 'sanity'

/**
 * Una persona del equipo.
 *
 * El modelo de permiso es la parte importante de este esquema, y es el mismo
 * que el de `project` y el de los logotipos de `siteSettings`: nada se publica
 * sin una autorización por escrito. La diferencia es de quién: ahí es de una
 * marca, aquí es de una persona, y su nombre y su cara son datos personales.
 * Publicarlos sin su consentimiento no es un descuido de estilo.
 *
 * Como en los clientes, el permiso esconde a la persona ENTERA, no un campo
 * suelto: el filtro vive en la consulta (`teamQuery`), así que alguien sin
 * consentimiento no llega a existir en el JSON que recibe el navegador — ni su
 * nombre, ni la referencia a su foto. Un componente no puede leer la casilla y
 * por tanto no puede equivocarse con ella.
 *
 * Es un documento y no un objeto dentro de `siteSettings` porque está hecho
 * para crecer: hoy hay una persona y la web la presenta como fundadora;
 * mañana puede haber cinco y se convierte en la sección de equipo sin tocar el
 * esquema. Ver `People`, que elige la composición según cuántas vuelvan.
 */
export const teamMember = defineType({
  name: 'teamMember',
  title: 'Equipo',
  type: 'document',
  fields: [
    defineField({
      name: 'name',
      title: 'Nombre',
      type: 'string',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'role',
      title: 'Cargo',
      type: 'localeString',
      description: 'Por ejemplo: Fundadora y directora.',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'bio',
      title: 'Biografía',
      type: 'localeText',
      description:
        'Opcional. Unas frases. Solo se muestra cuando hay una sola persona en el equipo.',
    }),
    defineField({
      name: 'photo',
      title: 'Foto',
      type: 'image',
      options: {hotspot: true},
      description:
        'Opcional. Sin foto, el nombre y el cargo se muestran igualmente.',
    }),
    defineField({
      name: 'order',
      title: 'Orden',
      type: 'number',
      description: 'Las personas sin orden se colocan al final.',
      validation: (Rule) => Rule.integer(),
    }),
    defineField({
      name: 'consentGranted',
      title: '¿Tenemos su consentimiento por escrito?',
      type: 'boolean',
      initialValue: false,
      description:
        'Actívalo SOLO cuando esta persona haya confirmado por escrito que podemos publicar su nombre y su foto. Mientras esté desactivado, no aparece en la web.',
    }),
  ],
  orderings: [
    {
      title: 'Orden',
      name: 'manualOrder',
      by: [
        {field: 'order', direction: 'asc'},
        {field: 'name', direction: 'asc'},
      ],
    },
  ],
  preview: {
    select: {title: 'name', role: 'role.es', granted: 'consentGranted', media: 'photo'},
    // El mismo vocabulario 🔒 / ✅ que en proyectos y clientes, para que el
    // estado del permiso se lea igual en cualquier lista del Studio.
    prepare: ({title, role, granted, media}) => ({
      title: title || 'Sin nombre',
      subtitle: granted ? `✅ Publicado${role ? ` · ${role}` : ''}` : '🔒 Sin consentimiento',
      media,
    }),
  },
})
