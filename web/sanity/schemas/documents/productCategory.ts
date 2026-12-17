import {defineField, defineType} from 'sanity';
import {LANGUAGE_OPTIONS, PRODUCT_CATEGORY_SECTIONS, uniquePerLanguage, validateSlug} from '../lib/validation';
import {allSectionTypes} from '../objects/section-registry';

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
      options: {source: 'title', maxLength: 80, isUnique: uniquePerLanguage},
      validation: (rule) => rule.required().custom((value) => validateSlug(value?.current)),
    }),
    defineField({name: 'parentKey', title: 'Parent key', type: 'string'}),
    // v2.6: explicit Home / Products / <name> trail.
    defineField({
      name: 'breadcrumbs',
      title: 'Breadcrumb items',
      type: 'array',
      of: [
        {
          type: 'object',
          name: 'categoryBreadcrumbItem',
          fields: [
            {name: 'label', title: 'Label', type: 'string'},
            {name: 'href', title: 'URL', type: 'string'},
          ],
        },
      ],
    }),
    defineField({name: 'intro', title: 'Intro', type: 'array', of: [{type: 'block'}]}),
    defineField({
      name: 'familyKeys',
      title: 'Family keys',
      type: 'array',
      of: [{type: 'string'}],
      description: 'Language-neutral keys covered by this category (spec 2.12).',
    }),
    defineField({
      name: 'gradeOrder',
      title: 'Grade order',
      type: 'array',
      of: [{type: 'string'}],
      description: 'Display order for grades such as 40, 90 (spec 2.12).',
    }),
    defineField({
      name: 'sections',
      title: 'Sections',
      type: 'array',
      of: allSectionTypes.map((type) => ({type: type.name})),
      validation: (rule) =>
        rule.custom((value) => {
          if (!Array.isArray(value) || value.length === 0) return true;
          const first = (value[0] as {_type?: string})?._type;
          if (first !== 'familyMenu' && first !== 'pageHeader') {
            return 'The first product category section must be familyMenu (or pageHeader).';
          }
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
