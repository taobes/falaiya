import {defineField, defineType} from 'sanity';

export const localizedLink = defineType({
  name: 'localizedLink',
  title: 'Localized link',
  type: 'object',
  fields: [
    defineField({name: 'label', title: 'Label', type: 'localizedStringRequired', validation: (rule) => rule.required()}),
    defineField({name: 'pageRef', title: 'Page', type: 'reference', to: [{type: 'page'}]}),
    defineField({name: 'href', title: 'External URL', type: 'url'}),
  ],
});
