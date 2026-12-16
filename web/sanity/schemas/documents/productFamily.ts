import {defineField, defineType} from 'sanity';

export const productFamily = defineType({
  name: 'productFamily',
  title: 'Product family / 产品事实母体',
  type: 'document',
  fields: [
    defineField({
      name: 'familyKey',
      title: 'Family key',
      type: 'string',
      description: 'Language-neutral key, for example pf-001.',
      validation: (rule) =>
        rule
          .required()
          .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {name: 'lowercase key'})
          .error('Use lowercase letters, numbers and hyphens.'),
    }),
    defineField({
      name: 'model',
      title: 'Model',
      type: 'fact',
      validation: (rule) =>
        rule.required().custom((value) =>
          (value as {status?: string} | undefined)?.status === 'verified'
            ? true
            : 'Core model facts must be verified before publishing.',
        ),
    }),
    defineField({
      name: 'categoryKey',
      title: 'Category key',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'media',
      title: 'Media',
      type: 'array',
      of: [
        {
          type: 'image',
          options: {hotspot: true},
          fields: [{name: 'internalNote', type: 'string', title: 'Internal note'}],
        },
      ],
      validation: (rule) => rule.required().min(1).max(10),
    }),
    defineField({
      name: 'specs',
      title: 'Specifications',
      type: 'array',
      of: [
        {
          type: 'object',
          name: 'spec',
          fields: [
            defineField({name: 'specKey', title: 'Spec key', type: 'string', validation: (rule) => rule.required()}),
            defineField({name: 'value', title: 'Value', type: 'fact', validation: (rule) => rule.required()}),
            defineField({name: 'unit', title: 'Unit', type: 'string'}),
            defineField({name: 'groupKey', title: 'Group key', type: 'string'}),
          ],
          preview: {select: {title: 'specKey', subtitle: 'value.value'}},
        },
      ],
      validation: (rule) => rule.required().min(3),
    }),
    defineField({name: 'moq', title: 'MOQ', type: 'fact'}),
    defineField({name: 'leadTime', title: 'Lead time', type: 'fact'}),
    defineField({name: 'hsCode', title: 'HS code', type: 'fact'}),
    defineField({
      name: 'certifications',
      title: 'Certifications',
      type: 'array',
      of: [
        {
          type: 'object',
          fields: [
            {name: 'code', title: 'Code', type: 'string'},
            {name: 'certificateImage', title: 'Certificate image', type: 'image'},
            {name: 'validUntil', title: 'Valid until', type: 'fact'},
          ],
        },
      ],
      validation: (rule) => rule.max(8),
    }),
    defineField({name: 'capacity', title: 'Capacity', type: 'fact'}),
    defineField({
      name: 'packaging',
      title: 'Packaging',
      type: 'array',
      of: [
        {
          type: 'object',
          fields: [
            {name: 'type', title: 'Type', type: 'string'},
            {name: 'cartonQty', title: 'Carton quantity', type: 'fact'},
            {name: 'size', title: 'Size', type: 'fact'},
          ],
        },
      ],
    }),
    defineField({
      name: 'lifecycle',
      title: 'Lifecycle',
      type: 'string',
      options: {list: ['active', 'discontinued', 'draft'], layout: 'radio'},
      initialValue: 'draft',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'dataStatus',
      title: 'Data status',
      type: 'string',
      options: {list: ['verified', 'partial', 'unverified'], layout: 'radio'},
      initialValue: 'verified',
      readOnly: true,
      validation: (rule) => rule.required(),
    }),
    defineField({name: 'sourceNote', title: 'Source note', type: 'text', rows: 2}),
  ],
  preview: {
    select: {title: 'familyKey', subtitle: 'model.value'},
    prepare: ({title, subtitle}) => ({title: title || 'Product family', subtitle}),
  },
});
