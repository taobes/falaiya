import {defineField, defineType} from 'sanity';
import {LANGUAGE_OPTIONS, validateSlug} from '../lib/validation';

export const blogPost = defineType({
  name: 'blogPost',
  title: 'Blog post / 资讯',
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
      name: 'postKey',
      title: 'Post key',
      type: 'string',
      validation: (rule) =>
        rule
          .required()
          .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {name: 'lowercase key'}),
    }),
    defineField({name: 'title', title: 'Title', type: 'string', validation: (rule) => rule.required().min(5).max(90)}),
    defineField({
      name: 'slug',
      title: 'Slug',
      type: 'slug',
      options: {source: 'title', maxLength: 80},
      validation: (rule) => rule.required().custom((value) => validateSlug(value?.current)),
    }),
    defineField({name: 'excerpt', title: 'Excerpt', type: 'text', rows: 3, validation: (rule) => rule.min(40).max(200).warning()}),
    defineField({
      name: 'coverImage',
      title: 'Cover image',
      type: 'image',
      options: {hotspot: true},
      fields: [{name: 'alt', type: 'string', title: 'Alt text'}],
    }),
    defineField({
      name: 'body',
      title: 'Body',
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
        {type: 'image', options: {hotspot: true}, fields: [{name: 'alt', type: 'string', title: 'Alt text'}]},
      ],
      validation: (rule) => rule.required(),
    }),
    defineField({name: 'publishedAt', title: 'Published at', type: 'datetime', validation: (rule) => rule.required()}),
    defineField({name: 'categoryKey', title: 'Category key', type: 'string'}),
    defineField({name: 'authorName', title: 'Author name', type: 'string'}),
    defineField({name: 'authorRole', title: 'Author role', type: 'string'}),
    defineField({
      name: 'articleMeta',
      title: 'Article meta',
      type: 'articleMeta',
      description: 'Detail page byline (spec 2.12). Reading time is computed from the body.',
    }),
    defineField({
      name: 'listingMeta',
      title: 'Listing meta',
      type: 'object',
      description: 'Listing card display switches (spec 2.12).',
      fields: [
        defineField({name: 'showExcerpt', title: 'Show excerpt', type: 'boolean', initialValue: true}),
        defineField({name: 'showCover', title: 'Show cover', type: 'boolean', initialValue: true}),
        defineField({name: 'showCategory', title: 'Show category', type: 'boolean', initialValue: true}),
      ],
    }),
    defineField({name: 'featured', title: 'Featured', type: 'boolean', initialValue: false}),
    defineField({name: 'seo', title: 'SEO', type: 'seo', validation: (rule) => rule.required()}),
    defineField({
      name: 'translationStatus',
      title: 'Translation status',
      type: 'string',
      options: {list: ['as-is', 'reviewed', 'needs-review'], layout: 'radio'},
      initialValue: 'as-is',
      validation: (rule) => rule.required(),
    }),
  ],
  preview: {
    select: {title: 'title', subtitle: 'language', slug: 'slug.current'},
    prepare: ({title, subtitle, slug}) => ({
      title: title || 'Untitled post',
      subtitle: [subtitle?.toUpperCase(), slug].filter(Boolean).join(' · '),
    }),
  },
});

export const blogCategory = defineType({
  name: 'blogCategory',
  title: 'Blog category / 资讯分类',
  type: 'document',
  fields: [
    defineField({
      name: 'language',
      title: 'Language / 语言',
      type: 'string',
      options: {list: LANGUAGE_OPTIONS, layout: 'radio'},
      validation: (rule) => rule.required(),
    }),
    defineField({name: 'categoryKey', title: 'Category key', type: 'string', validation: (rule) => rule.required()}),
    defineField({name: 'title', title: 'Title', type: 'string', validation: (rule) => rule.required().min(2).max(40)}),
    defineField({
      name: 'slug',
      title: 'Slug',
      type: 'slug',
      options: {source: 'title', maxLength: 80},
      validation: (rule) => rule.required().custom((value) => validateSlug(value?.current)),
    }),
    defineField({name: 'description', title: 'Description', type: 'text', rows: 2, validation: (rule) => rule.max(160)}),
  ],
  preview: {select: {title: 'title', subtitle: 'language'}},
});
