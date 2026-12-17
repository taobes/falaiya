import {defineType} from 'sanity';
import {hrefField} from '../lib/links';

export const link = defineType({
  name: 'link',
  title: 'Link',
  type: 'object',
  fields: [
    hrefField({required: true}),
    {name: 'blank', title: 'Open in a new tab', type: 'boolean', initialValue: false},
    // Reference markup sometimes marks a link with a CSS hook; renderer only
    // reuses it verbatim, so editors never need to touch it.
    {name: 'class', title: 'Reference class', type: 'string', readOnly: true, hidden: true},
  ],
});
