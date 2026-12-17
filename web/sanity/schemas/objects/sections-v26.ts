import {defineField, defineType} from 'sanity';
import {sectionBase} from './section-shared';

/**
 * v2.6 pageSection variants. These close the remaining reference-DOM gaps found
 * by the 28-page audit; no new top-level document types and no raw HTML fields.
 */
function sectionV26(
  name: string,
  title: string,
  fields: ReturnType<typeof defineField>[],
  options: {headingRequired?: boolean; headingMax?: number} = {},
) {
  return defineType({
    name,
    title,
    type: 'object',
    fields: [...sectionBase(options), ...fields],
    preview: {select: {title: 'heading', subtitle: 'eyebrow'}},
  });
}

/** Numbered document cards used on the quality page (two lists). */
export const documentList = sectionV26(
  'documentList',
  'Document list',
  [
    defineField({name: 'showIndex', title: 'Show index', type: 'boolean', initialValue: true}),
    defineField({
      name: 'items',
      title: 'Documents',
      type: 'array',
      validation: (rule) => rule.required().min(1).max(6),
      of: [
        {
          type: 'object',
          name: 'documentListItem',
          fields: [
            defineField({name: 'index', title: 'Index label', type: 'string'}),
            defineField({name: 'title', title: 'Title', type: 'string', validation: (rule) => rule.required()}),
            defineField({name: 'body', title: 'Body', type: 'text', rows: 2}),
            defineField({name: 'ctaLabel', title: 'Link label', type: 'string'}),
            defineField({name: 'ctaHref', title: 'Link URL', type: 'string'}),
          ],
          preview: {select: {title: 'title', subtitle: 'index'}},
        },
      ],
    }),
    defineField({name: 'note', title: 'Note', type: 'text', rows: 2}),
  ],
  {headingRequired: true},
);

/** Applications index cards with D08 scene placeholders. */
export const applicationGrid = sectionV26('applicationGrid', 'Application grid', [
  defineField({
    name: 'items',
    title: 'Applications',
    type: 'array',
    validation: (rule) => rule.required().min(1).max(12),
    of: [
      {
        type: 'object',
        name: 'applicationGridItem',
        fields: [
          defineField({name: 'href', title: 'URL', type: 'string', validation: (rule) => rule.required()}),
          defineField({name: 'appClass', title: 'Application class', type: 'string'}),
          defineField({name: 'slotFile', title: 'Image slot file', type: 'string'}),
          defineField({name: 'slotAlt', title: 'Image alt text', type: 'string'}),
          defineField({name: 'slotAriaLabel', title: 'Placeholder ARIA label', type: 'string'}),
          defineField({name: 'slotTitle', title: 'Placeholder title', type: 'string'}),
          defineField({name: 'slotDescription', title: 'Placeholder description', type: 'string'}),
          defineField({name: 'slotNote', title: 'Placeholder note', type: 'string'}),
          defineField({name: 'title', title: 'Card title', type: 'string', validation: (rule) => rule.required()}),
          defineField({name: 'body', title: 'Card body', type: 'text', rows: 2}),
          defineField({name: 'linkLabel', title: 'Link label', type: 'string'}),
        ],
        preview: {select: {title: 'title', subtitle: 'href'}},
      },
    ],
  }),
]);

/** In-page anchor navigation on product category pages. */
export const anchorNav = sectionV26('anchorNav', 'Anchor navigation', [
  defineField({
    name: 'items',
    title: 'Links',
    type: 'array',
    validation: (rule) => rule.required().min(1).max(10),
    of: [
      {
        type: 'object',
        name: 'anchorNavItem',
        fields: [
          defineField({name: 'label', title: 'Label', type: 'string', validation: (rule) => rule.required()}),
          defineField({name: 'href', title: 'Anchor', type: 'string', validation: (rule) => rule.required()}),
        ],
        preview: {select: {title: 'label', subtitle: 'href'}},
      },
    ],
  }),
]);

export const sectionTypesV26 = [documentList, applicationGrid, anchorNav];
