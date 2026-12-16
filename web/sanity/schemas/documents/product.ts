import {defineField, defineType} from 'sanity';
import {LANGUAGE_OPTIONS, validateSlug} from '../lib/validation';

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
      options: {source: 'title', maxLength: 80},
      validation: (rule) => rule.required().custom((value) => validateSlug(value?.current)),
    }),
    defineField({
      name: 'shortDescription',
      title: 'Short description',
      type: 'text',
      rows: 3,
      validation: (rule) => rule.required().min(20).max(200).warning('Aim for 20–200 characters.'),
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
