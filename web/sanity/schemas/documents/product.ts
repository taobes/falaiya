import {defineField, defineType} from 'sanity';
import {LANGUAGE_OPTIONS, uniquePerLanguage, validateSlug} from '../lib/validation';

export const product = defineType({
  name: 'product',
  title: 'Product / 产品详情文本',
  type: 'document',
  fields: [
    defineField({
      name: 'language',
      title: 'Language / 语言',
      type: 'string',
      options: {list: LANGUAGE_OPTIONS, layout: 'radio'},
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'family',
      title: 'Product family',
      type: 'reference',
      to: [{type: 'productFamily'}],
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'title',
      title: 'Title',
      type: 'string',
      validation: (rule) => rule.required().min(2).max(90),
    }),
    defineField({
      name: 'slug',
      title: 'Slug',
      type: 'slug',
      options: {source: 'title', maxLength: 80, isUnique: uniquePerLanguage},
      validation: (rule) => rule.required().custom((value) => validateSlug(value?.current)),
    }),
    defineField({
      name: 'shortDescription',
      title: 'Short description',
      type: 'text',
      rows: 3,
      validation: (rule) => rule.required().min(20).max(200).warning('Aim for 20–200 characters.'),
    }),
    // v2.6: translated card labels. The reference translates these per locale,
    // so they cannot live on the language-neutral family.
    defineField({name: 'identityTag', title: 'Identity tag', type: 'string'}),
    defineField({name: 'applicationKeys', title: 'Application filter keys', type: 'array', of: [{type: 'string'}]}),
    // v2.6: localized card labels used by the catalog, home and application grids.
    defineField({
      name: 'catalog',
      title: 'Catalog card',
      type: 'object',
      fields: [
        {name: 'fullLabel', title: 'Full label', type: 'string'},
        {name: 'form', title: 'Physical form', type: 'string'},
        {name: 'focus', title: 'Selection focus', type: 'string'},
        {name: 'imageCaption', title: 'Image caption', type: 'string'},
        {name: 'metaLabel', title: 'Meta label', type: 'string'},
        {name: 'formLabel', title: 'Form attribute label', type: 'string'},
        {name: 'applicationsLabel', title: 'Applications attribute label', type: 'string'},
        {name: 'searchText', title: 'Search text', type: 'string'},
        {name: 'viewAriaLabel', title: 'View link ARIA label', type: 'string'},
        {name: 'contactHref', title: 'Enquiry URL', type: 'string'},
      ],
    }),
    defineField({
      name: 'description',
      title: 'Description',
      type: 'array',
      of: [
        {
          type: 'block',
          styles: [
            {title: 'Normal', value: 'normal'},
            {title: 'H2', value: 'h2'},
            {title: 'H3', value: 'h3'},
          ],
          marks: {
            decorators: [
              {title: 'Strong', value: 'strong'},
              {title: 'Italic', value: 'em'},
            ],
            annotations: [{type: 'link', name: 'link', title: 'Link'}],
          },
        },
      ],
    }),
    defineField({
      name: 'features',
      title: 'Features',
      type: 'array',
      of: [
        {
          type: 'object',
          fields: [
            {name: 'title', type: 'string', title: 'Title'},
            {name: 'description', type: 'text', title: 'Description', rows: 2},
            {name: 'icon', type: 'string', title: 'Icon'},
          ],
        },
      ],
      validation: (rule) => rule.max(8),
    }),
    defineField({name: 'applications', title: 'Applications', type: 'array', of: [{type: 'string'}], validation: (rule) => rule.max(8)}),
    defineField({
      name: 'specGroupLabels',
      title: 'Spec group labels',
      type: 'array',
      description: 'Translations for family.specGroups (spec 2.12).',
      of: [
        {
          type: 'object',
          name: 'specGroupLabel',
          fields: [
            defineField({name: 'groupKey', title: 'Group key', type: 'string', validation: (rule) => rule.required()}),
            defineField({name: 'groupLabel', title: 'Group label', type: 'string', validation: (rule) => rule.required()}),
            defineField({
              name: 'columns',
              title: 'Columns',
              type: 'array',
              of: [
                {
                  type: 'object',
                  name: 'specGroupColumn',
                  fields: [
                    defineField({name: 'key', title: 'Key', type: 'string'}),
                    defineField({name: 'label', title: 'Label', type: 'string'}),
                  ],
                },
              ],
            }),
          ],
          preview: {select: {title: 'groupLabel', subtitle: 'groupKey'}},
        },
      ],
    }),
    defineField({
      name: 'applicationLabels',
      title: 'Application labels',
      type: 'array',
      description: 'Translations for family.applicationUses (spec 2.12).',
      of: [
        {
          type: 'object',
          name: 'applicationLabel',
          fields: [
            defineField({name: 'industryKey', title: 'Industry key', type: 'string', validation: (rule) => rule.required()}),
            defineField({name: 'industryLabel', title: 'Industry label', type: 'string'}),
            defineField({name: 'functionLabel', title: 'Function label', type: 'string'}),
          ],
          preview: {select: {title: 'industryLabel', subtitle: 'industryKey'}},
        },
      ],
    }),
    defineField({
      name: 'fileLabels',
      title: 'File labels',
      type: 'array',
      description: 'Translations for family.files (spec 2.12).',
      of: [
        {
          type: 'object',
          name: 'fileLabel',
          fields: [
            defineField({name: 'docType', title: 'Document type', type: 'string'}),
            defineField({name: 'label', title: 'Label', type: 'string'}),
            defineField({name: 'fileMeta', title: 'File meta', type: 'string'}),
          ],
        },
      ],
    }),
    defineField({
      name: 'galleryCaptions',
      title: 'Gallery captions',
      type: 'array',
      description: 'Translations for family.gallery (spec 2.12).',
      of: [
        {
          type: 'object',
          name: 'galleryCaption',
          fields: [
            defineField({name: 'imageIndex', title: 'Image index', type: 'number', validation: (rule) => rule.required().integer().min(0)}),
            defineField({name: 'caption', title: 'Caption', type: 'string'}),
          ],
        },
      ],
    }),
    defineField({
      name: 'mediaAlt',
      title: 'Media alt text',
      type: 'array',
      of: [
        {
          type: 'object',
          fields: [
            {name: 'mediaIndex', title: 'Media index', type: 'number', validation: (rule) => rule.required().integer().min(0)},
            {name: 'alt', title: 'Alt text', type: 'string', validation: (rule) => rule.required()},
          ],
        },
      ],
      validation: (rule) => rule.required().min(1),
    }),
    defineField({name: 'seo', title: 'SEO', type: 'seo', validation: (rule) => rule.required()}),
    defineField({
      name: 'translationStatus',
      title: 'Translation status',
      type: 'string',
      options: {list: ['as-is', 'reviewed', 'needs-review'], layout: 'radio'},
      initialValue: 'as-is',
      validation: (rule) => rule.required(),
    }),
    defineField({name: 'translationReviewNote', title: 'Translation review note', type: 'text', rows: 2}),
    defineField({
      name: 'relatedFamilies',
      title: 'Related families',
      type: 'array',
      of: [{type: 'reference', to: [{type: 'productFamily'}]}],
      validation: (rule) => rule.max(4),
    }),
  ],
  preview: {
    select: {title: 'title', subtitle: 'language', slug: 'slug.current'},
    prepare: ({title, subtitle, slug}) => ({
      title: title || 'Untitled product',
      subtitle: [subtitle?.toUpperCase(), slug].filter(Boolean).join(' · '),
    }),
  },
});
