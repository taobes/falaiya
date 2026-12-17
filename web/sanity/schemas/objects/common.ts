import {defineField, defineType} from 'sanity';
import {hrefField} from '../lib/links';
import {localizedString} from './localized';

export const seo = defineType({
  name: 'seo',
  title: 'SEO',
  type: 'object',
  fields: [
    defineField({
      name: 'metaTitle',
      title: 'Meta title',
      type: 'string',
      description: 'Optional. The page title is used when empty.',
      validation: (rule) =>
        rule.max(60).warning('Longer than 60 characters may be truncated.'),
    }),
    defineField({
      name: 'metaDescription',
      title: 'Meta description',
      type: 'text',
      rows: 3,
      description: 'Optional. The page title/excerpt is used when empty.',
      validation: (rule) =>
        rule
          .max(160)
          .error('Meta descriptions longer than 160 characters are truncated.')
          .min(54)
          .warning('Shorter than 54 characters (the shortest reference description) is usually too short.'),
    }),
    defineField({
      name: 'ogImage',
      title: 'Open Graph image',
      type: 'image',
      description: 'Recommended 1200×630.',
      options: {hotspot: true},
    }),
    defineField({
      name: 'noIndex',
      title: 'No index',
      type: 'boolean',
      initialValue: false,
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'canonicalOverride',
      title: 'Canonical override',
      type: 'url',
      description: 'Only for exceptional cases. The site generates canonical URLs by default.',
    }),
    defineField({
      name: 'keywords',
      title: 'Internal keywords',
      type: 'array',
      of: [{type: 'string'}],
      description: 'Internal only. Not rendered as a meta keywords tag.',
    }),
  ],
});

export const cta = defineType({
  name: 'cta',
  title: 'CTA',
  type: 'object',
  fields: [
    defineField({name: 'label', title: 'Label', type: 'string', validation: (rule) => rule.required().max(24)}),
    defineField({
      name: 'linkType',
      title: 'Link type',
      type: 'string',
      options: {list: ['internal', 'external'], layout: 'radio'},
      initialValue: 'internal',
    }),
    defineField({name: 'internalPage', title: 'Internal page', type: 'reference', to: [{type: 'page'}]}),
    hrefField({description: 'External URL or site path; empty when an internal page is selected.'}),
    defineField({
      name: 'style',
      title: 'Style',
      type: 'string',
      options: {list: ['primary', 'secondary', 'text']},
    }),
  ],
});

export const fact = defineType({
  name: 'fact',
  title: 'Fact / 核实数据',
  type: 'object',
  fields: [
    defineField({
      name: 'value',
      title: 'Value',
      type: 'string',
      description: 'Language-neutral value, for example 500, CE or 304.',
      validation: (rule) => rule.required().max(80),
    }),
    defineField({
      name: 'unit',
      title: 'Unit',
      type: 'string',
      options: {list: ['pcs', 'kg', 'mm', 'cm', 'm', 'days', 'tons', '%']},
    }),
    defineField({
      name: 'status',
      title: 'Verification status',
      type: 'string',
      options: {
        list: [
          {title: 'Verified / 已核实', value: 'verified'},
          {title: 'Unverified / 待核实', value: 'unverified'},
          {title: 'Internal only / 仅内部', value: 'internal'},
        ],
        layout: 'radio',
      },
      initialValue: 'verified',
      validation: (rule) => rule.required(),
    }),
    defineField({name: 'source', title: 'Source', type: 'string'}),
    defineField({name: 'verifiedAt', title: 'Verified at', type: 'datetime'}),
    defineField({name: 'verifiedBy', title: 'Verified by', type: 'string'}),
    defineField({
      name: 'publicNote',
      title: 'Public note',
      type: 'localizedString',
      description: 'Never use this for "indicative" or "subject to quotation" disclaimers (D07).',
    }),
    defineField({name: 'internalNote', title: 'Internal note', type: 'text', rows: 2}),
  ],
  preview: {select: {title: 'value', subtitle: 'status'}},
});
