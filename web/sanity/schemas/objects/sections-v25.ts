import {defineField, defineType} from 'sanity';
import {sectionBase} from './section-shared';

/**
 * v2.5 pageSection variants (addendum 3.2). Only the homepage modules that
 * have no v2.4 equivalent. No new top-level document types.
 */
function sectionV25(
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

export const buyerStrip = sectionV25('buyerStrip', 'Buyer strip', [
  defineField({
    name: 'items',
    title: 'Buyer types',
    type: 'array',
    of: [{type: 'string'}],
    validation: (rule) => rule.required().min(3).max(6),
  }),
]);

export const productRangeIndex = sectionV25(
  'productRangeIndex',
  'Product range index',
  [
    defineField({
      name: 'items',
      title: 'Families',
      type: 'array',
      validation: (rule) => rule.required().min(3).max(12),
      of: [
        {
          type: 'object',
          name: 'rangeIndexItem',
          fields: [
            defineField({name: 'familyRef', title: 'Product family', type: 'reference', to: [{type: 'productFamily'}]}),
            defineField({name: 'label', title: 'Label', type: 'string', validation: (rule) => rule.required()}),
            defineField({name: 'badge', title: 'Badge', type: 'string'}),
            defineField({name: 'href', title: 'URL', type: 'string'}),
          ],
          preview: {select: {title: 'label', subtitle: 'badge'}},
        },
      ],
    }),
    defineField({name: 'cta', title: 'CTA', type: 'cta'}),
  ],
  {headingRequired: true},
);

export const documentBand = sectionV25(
  'documentBand',
  'Document band',
  [
    defineField({name: 'body', title: 'Body', type: 'text', rows: 3}),
    defineField({
      name: 'items',
      title: 'Documents',
      type: 'array',
      validation: (rule) => rule.required().min(1).max(6),
      of: [
        {
          type: 'object',
          name: 'documentBandItem',
          fields: [
            defineField({name: 'title', title: 'Title', type: 'string', validation: (rule) => rule.required()}),
            defineField({name: 'description', title: 'Description', type: 'string'}),
          ],
          preview: {select: {title: 'title', subtitle: 'description'}},
        },
      ],
    }),
    defineField({name: 'cta', title: 'CTA', type: 'cta'}),
    defineField({name: 'note', title: 'Note', type: 'string'}),
  ],
  {headingRequired: true},
);

export const technicalPanel = sectionV25(
  'technicalPanel',
  'Technical panel',
  [
    defineField({name: 'body', title: 'Body', type: 'text', rows: 3}),
    defineField({name: 'bullets', title: 'Bullets', type: 'array', of: [{type: 'string'}]}),
    defineField({name: 'cta', title: 'CTA', type: 'cta'}),
    defineField({
      name: 'images',
      title: 'Images',
      type: 'array',
      validation: (rule) => rule.min(1).max(2),
      of: [
        {
          type: 'object',
          name: 'technicalImage',
          fields: [
            defineField({
              name: 'image',
              title: 'Image',
              type: 'image',
              options: {hotspot: true},
              fields: [
                {name: 'alt', title: 'Alt text', type: 'string'},
                {name: 'caption', title: 'Caption', type: 'string'},
                {name: 'width', title: 'Width', type: 'number'},
                {name: 'height', title: 'Height', type: 'number'},
              ],
            }),
            defineField({name: 'alt', title: 'Alt text', type: 'string', validation: (rule) => rule.required()}),
            defineField({name: 'caption', title: 'Caption', type: 'string'}),
          ],
          preview: {select: {title: 'caption', media: 'image'}},
        },
      ],
    }),
    defineField({name: 'note', title: 'Note', type: 'string'}),
  ],
  {headingRequired: true},
);

export const applicationShowcase = sectionV25(
  'applicationShowcase',
  'Application showcase',
  [
    defineField({
      name: 'image',
      title: 'Image',
      type: 'image',
      options: {hotspot: true},
      fields: [
        {name: 'alt', type: 'string', title: 'Alt text'},
        {name: 'caption', type: 'string', title: 'Caption'},
      ],
    }),
    defineField({name: 'cta', title: 'CTA', type: 'cta'}),
    // v2.7: reference showcase prints a short summary before the CTA.
    defineField({name: 'summary', title: 'Summary', type: 'text', rows: 2}),
    defineField({
      name: 'items',
      title: 'Applications',
      type: 'array',
      validation: (rule) => rule.required().min(3).max(8),
      of: [
        {
          type: 'object',
          name: 'applicationShowcaseItem',
          fields: [
            defineField({name: 'title', title: 'Title', type: 'string', validation: (rule) => rule.required()}),
            defineField({name: 'description', title: 'Description', type: 'text', rows: 2}),
            // v2.7: reference cards carry a short summary line before the link.
            defineField({name: 'summary', title: 'Summary', type: 'string'}),
            defineField({name: 'href', title: 'URL', type: 'string', validation: (rule) => rule.required()}),
          ],
          preview: {select: {title: 'title', subtitle: 'href'}},
        },
      ],
    }),
  ],
  {headingRequired: true},
);

export const sectionTypesV25 = [
  buyerStrip,
  productRangeIndex,
  documentBand,
  technicalPanel,
  applicationShowcase,
];
