import {defineField, defineType} from 'sanity';

export const link = defineType({
  name: 'link',
  title: 'Link',
  type: 'object',
  fields: [
    defineField({name: 'href', title: 'URL', type: 'url', validation: (rule) => rule.required()}),
    defineField({name: 'blank', title: 'Open in a new tab', type: 'boolean', initialValue: false}),
  ],
});
