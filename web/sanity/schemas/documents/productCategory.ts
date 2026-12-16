import {defineField, defineType} from 'sanity';
import {LANGUAGE_OPTIONS, PRODUCT_CATEGORY_SECTIONS, validateSlug} from '../lib/validation';
import {ctaBanner, faqAccordion, productGrid, richText} from '../objects/sections';

export const productCategory = defineType({
  name: 'productCategory',
  title: 'Product category / 产品分类页',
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
      name: 'categoryKey',
      title: 'Category key',
      type: 'string',
      validation: (rule) =>
        rule
          .required()
          .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {name: 'lowercase key'}),
    }),
    defineField({name: 'title', title: 'Title / H1', type: 'string', validation: (rule) => rule.required().min(2).max(60)}),
    defineField({
      name: 'slug',
      title: 'Slug',
      type: 'slug',
      options: {source: 'title', maxLength: 80},
      validation: (rule) => rule.required().custom((value) => validateSlug(value?.current)),
    }),
    defineField({name: 'parentKey', title: 'Parent key', type: 'string'}),
    defineField({name: 'intro', title: 'Intro', type: 'array', of: [{type: 'block'}]}),
    defineField({
      name: 'sections',
      title: 'Sections',
      type: 'array',
      of: [productGrid, richText, faqAccordion, ctaBanner].map((type) => ({type: type.name})),      validation: (rule) =>
        rule.custom((value) => {
          if (!Array.isArray(value) || value.length === 0) return true;
          const first = (value[0] as {_type?: string})?._type;
          if (first !== 'productGrid') return 'The first product category section must be productGrid.';
          for (const section of value) {
            const type = (section as {_type?: string})?._type;
            if (type && !PRODUCT_CATEGORY_SECTIONS.includes(type)) {
              return `Section "${type}" is not allowed on product categories.`;
            }
          }
          return true;
        }),
    }),
    defineField({name: 'image', title: 'Image', type: 'image', options: {hotspot: true}, fields: [{name: 'alt', type: 'string', title: 'Alt text'}]}),
    defineField({name: 'sortOrder', title: 'Sort order', type: 'number', validation: (rule) => rule.integer().min(0).max(99)}),
    defineField({name: 'showInNav', title: 'Show in navigation', type: 'boolean', initialValue: false}),
    defineField({name: 'seo', title: 'SEO', type: 'seo', validation: (rule) => rule.required()}),
    defineField({
      name: 'translationStatus',
      title: 'Translation status',
      type: 'string',
      options: {list: ['as-is', 'reviewed', 'needs-review'], layout: 'radio'},
      initialValue: 'as-is',
      validation: (rule) => rule.required(),
    }),
    defineField({name: 'copySource', title: 'Reference site URL', type: 'url'}),
    defineField({
      name: 'copyParity',
      title: 'Copy parity',
      type: 'string',
      options: {list: ['verbatim', 'brand-only', 'new'], layout: 'radio'},
      initialValue: 'verbatim',
    }),
  ],
  preview: {
    select: {title: 'title', subtitle: 'language', slug: 'slug.current'},
    prepare: ({title, subtitle, slug}) => ({
      title: title || 'Untitled category',
      subtitle: [subtitle?.toUpperCase(), slug].filter(Boolean).join(' · '),
    }),
  },
});
