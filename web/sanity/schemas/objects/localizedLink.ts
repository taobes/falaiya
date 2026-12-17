import {defineField, defineType} from 'sanity';
import {hrefField} from '../lib/links';

export const localizedLink = defineType({
  name: 'localizedLink',
  title: 'Localized link',
  type: 'object',
  fields: [
    defineField({name: 'label', title: 'Label', type: 'localizedStringRequired', validation: (rule) => rule.required()}),
    defineField({name: 'pageRef', title: 'Page', type: 'reference', to: [{type: 'page'}]}),
    hrefField({description: 'Site path (/ru/products) or external URL; empty when a page is selected.'}),
  ],
});
