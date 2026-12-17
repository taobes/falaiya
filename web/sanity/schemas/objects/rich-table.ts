import {defineField, defineType} from 'sanity';

/**
 * v2.5 (addendum 2.2): content tables inside PortableText bodies. Output is
 * fixed to the existing `.table-scroll > table.data-table` markup.
 */
export const richTable = defineType({
  name: 'richTable',
  title: 'Content table',
  type: 'object',
  fields: [
    defineField({
      name: 'ariaLabel',
      title: 'ARIA label',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({name: 'caption', title: 'Caption', type: 'string'}),
    defineField({
      name: 'columns',
      title: 'Columns',
      type: 'array',
      validation: (rule) => rule.max(8),
      of: [
        {
          type: 'object',
          name: 'richTableColumn',
          fields: [
            // v2.7: reference tables carry a visible label only; the key stays
            // optional for locale pairing.
            defineField({name: 'key', title: 'Key', type: 'string'}),
            defineField({name: 'label', title: 'Label', type: 'string', validation: (rule) => rule.required()}),
          ],
          preview: {select: {title: 'label'}},
        },
      ],
    }),
    defineField({
      name: 'rows',
      title: 'Rows',
      type: 'array',
      validation: (rule) => rule.required().min(1).max(50),
      of: [
        {
          type: 'object',
          name: 'richTableRow',
          fields: [
            defineField({
              name: 'cells',
              title: 'Cells',
              type: 'array',
              of: [{type: 'string'}],
              validation: (rule) => rule.required().min(1),
            }),
          ],
        },
      ],
    }),
    defineField({
      name: 'linkCells',
      title: 'Linked cells',
      type: 'array',
      of: [
        {
          type: 'object',
          name: 'richTableLinkCell',
          fields: [
            defineField({name: 'row', title: 'Row index', type: 'number', validation: (rule) => rule.required().integer().min(0)}),
            defineField({name: 'cell', title: 'Cell index', type: 'number', validation: (rule) => rule.required().integer().min(0)}),
            defineField({name: 'label', title: 'Label', type: 'string', validation: (rule) => rule.required()}),
            defineField({name: 'href', title: 'URL', type: 'string', validation: (rule) => rule.required()}),
          ],
          preview: {select: {title: 'label', subtitle: 'href'}},
        },
      ],
    }),
  ],
  preview: {
    select: {title: 'ariaLabel', subtitle: 'caption'},
    prepare: ({title, subtitle}) => ({title: title || 'Table', subtitle}),
  },
});
