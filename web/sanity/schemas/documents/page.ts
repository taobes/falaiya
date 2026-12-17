import {defineField, defineType} from 'sanity';
import {LANGUAGE_OPTIONS, PAGE_TYPE_OPTIONS, uniquePerLanguage, validateSectionTypes, validateSlug} from '../lib/validation';
import {allSectionTypes} from '../objects/section-registry';

export const page = defineType({
  name: 'page',
  title: 'Page / 页面',
  type: 'document',
  groups: [
    {name: 'content', title: 'Content', default: true},
    {name: 'seo', title: 'SEO'},
    {name: 'workflow', title: 'Workflow'},
  ],
  fields: [
    defineField({
      name: 'language',
      title: 'Language / 语言',
      type: 'string',
      options: {list: LANGUAGE_OPTIONS, layout: 'radio'},
      validation: (rule) => rule.required(),
      group: 'content',
    }),
    defineField({
      name: 'translationKey',
      title: 'Translation key',
      type: 'string',
      description: 'Language-neutral key shared by the en/ru/ar documents, for example "about".',
      validation: (rule) =>
        rule
          .required()
          .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {name: 'lowercase key'})
          .error('Use lowercase letters, numbers and hyphens.'),
      group: 'content',
    }),
    defineField({
      name: 'pageType',
      title: 'Page type',
      type: 'string',
      options: {list: PAGE_TYPE_OPTIONS, layout: 'radio'},
      validation: (rule) => rule.required(),
      group: 'content',
    }),
    defineField({
      name: 'title',
      title: 'Title / H1',
      type: 'string',
      validation: (rule) => rule.required().min(2).max(90),
      group: 'content',
    }),
    defineField({
      name: 'slug',
      title: 'Slug',
      type: 'slug',
      options: {source: 'title', maxLength: 80, isUnique: uniquePerLanguage},
      hidden: ({document}) => document?.pageType === 'home',
      validation: (rule) =>
        rule.custom((value, context) => {
          if (context.document?.pageType === 'home') return true;
          if (!value?.current) return 'A slug is required for this page.';
          return validateSlug(value.current);
        }),
      group: 'content',
    }),
    defineField({name: 'navLabel', title: 'Navigation label', type: 'string', validation: (rule) => rule.max(24), group: 'content'}),
    defineField({name: 'showInNav', title: 'Show in navigation', type: 'boolean', initialValue: false, group: 'content'}),
    defineField({name: 'navOrder', title: 'Navigation order', type: 'number', validation: (rule) => rule.integer().min(0).max(99).warning(), group: 'content'}),
    defineField({
      name: 'sections',
      title: 'Sections',
      type: 'array',
      of: allSectionTypes.map((type) => ({type: type.name})),
      validation: (rule) =>
        rule.required().min(1).custom((value, context) => validateSectionTypes(value, String(context.document?.pageType ?? ''))),
      group: 'content',
    }),
    defineField({
      name: 'seo',
      title: 'SEO',
      type: 'seo',
      validation: (rule) => rule.required(),
      group: 'seo',
    }),
    defineField({name: 'copySource', title: 'Reference site URL', type: 'url', group: 'workflow'}),
    defineField({
      name: 'copyParity',
      title: 'Copy parity',
      type: 'string',
      options: {list: ['verbatim', 'brand-only', 'new'], layout: 'radio'},
      initialValue: 'verbatim',
      validation: (rule) =>
        rule.required().custom((value, context) => {
          if (value === 'new' && !String(context.document?.copyNote ?? '').trim()) {
            return 'Explain why the copy is new when copyParity is "new".';
          }
          return true;
        }),
      group: 'workflow',
    }),
    defineField({name: 'copyNote', title: 'Copy note', type: 'text', rows: 2, validation: (rule) => rule.max(200), group: 'workflow'}),
    defineField({
      name: 'translationStatus',
      title: 'Translation status',
      type: 'string',
      options: {list: ['as-is', 'reviewed', 'needs-review'], layout: 'radio'},
      initialValue: 'as-is',
      validation: (rule) =>
        rule.required().custom((value, context) => {
          if (value === 'needs-review' && !String(context.document?.translationReviewNote ?? '').trim()) {
            return 'Add a review note when the translation needs review.';
          }
          if (value === 'reviewed' && !String(context.document?.reviewedBy ?? '').trim()) {
            return 'Add reviewedBy when the translation is reviewed.';
          }
          return true;
        }),
      group: 'workflow',
    }),
    defineField({name: 'translationReviewNote', title: 'Translation review note', type: 'text', rows: 2, group: 'workflow'}),
    defineField({name: 'reviewedBy', title: 'Reviewed by', type: 'string', group: 'workflow'}),
    defineField({name: 'reviewedAt', title: 'Reviewed at', type: 'datetime', group: 'workflow'}),
  ],
  preview: {
    select: {title: 'title', subtitle: 'language', slug: 'slug.current', pageType: 'pageType'},
    prepare: ({title, subtitle, slug, pageType}) => ({
      title: title || 'Untitled page',
      subtitle: [subtitle?.toUpperCase(), pageType, slug ? `/${slug}` : '/'].filter(Boolean).join(' · '),
    }),
  },
});
