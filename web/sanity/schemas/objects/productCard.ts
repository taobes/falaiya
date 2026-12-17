import {defineField, defineType} from 'sanity';

/**
 * One product card inside a page section.
 *
 * The reference site labels the same family differently on each template, so a
 * card keeps its verbatim display copy next to the product/family reference.
 * Missing fields fall back to the referenced product document.
 */
export const productCard = defineType({
  name: 'productCard',
  title: 'Product card / 产品卡片',
  type: 'object',
  fields: [
    defineField({name: 'product', title: 'Product', type: 'reference', to: [{type: 'product'}]}),
    defineField({name: 'family', title: 'Product family', type: 'reference', to: [{type: 'productFamily'}]}),
    defineField({name: 'title', title: 'Card title', type: 'string'}),
    defineField({name: 'href', title: 'Card URL', type: 'string'}),
    defineField({
      name: 'image',
      title: 'Card image',
      type: 'image',
      options: {hotspot: true},
      fields: [defineField({name: 'alt', title: 'Alt text', type: 'string'}), defineField({name: 'caption', title: 'Caption', type: 'string'})],
    }),
    defineField({name: 'imageCaption', title: 'Image caption', type: 'string'}),
    defineField({name: 'identityTag', title: 'Identity tag', type: 'string'}),
    defineField({name: 'fullLabel', title: 'Full label', type: 'string'}),
    defineField({name: 'form', title: 'Physical form', type: 'string'}),
    defineField({name: 'focus', title: 'Selection focus', type: 'string'}),
    defineField({name: 'metaLabel', title: 'Meta label', type: 'string'}),
    defineField({name: 'applicationText', title: 'Applications text', type: 'string'}),
    defineField({name: 'applicationKeys', title: 'Application filter keys', type: 'array', of: [{type: 'string'}]}),
    defineField({name: 'viewAriaLabel', title: 'View link ARIA label', type: 'string'}),
    defineField({name: 'contactHref', title: 'Enquiry URL', type: 'string'}),
    // Snapshot fields kept in step with the imported reference pages; the
    // renderer reads the referenced product for these, so they stay read-only.
    defineField({name: 'slug', title: 'Slug snapshot', type: 'slug', readOnly: true, hidden: true}),
    defineField({name: 'url', title: 'URL snapshot', type: 'string', readOnly: true, hidden: true}),
    defineField({name: 'formLabel', title: 'Form label snapshot', type: 'string', readOnly: true, hidden: true}),
    defineField({
      name: 'applicationsLabel',
      title: 'Applications label snapshot',
      type: 'string',
      readOnly: true,
      hidden: true,
    }),
    defineField({
      name: 'catalog',
      title: 'Catalog snapshot',
      type: 'object',
      readOnly: true,
      hidden: true,
      options: {collapsible: true, collapsed: true},
      fields: [
        {name: 'fullLabel', title: 'Full label', type: 'string'},
        {name: 'form', title: 'Form', type: 'string'},
        {name: 'formLabel', title: 'Form label', type: 'string'},
        {name: 'applicationsLabel', title: 'Applications label', type: 'string'},
        {name: 'focus', title: 'Focus', type: 'string'},
        {name: 'imageCaption', title: 'Image caption', type: 'string'},
        {name: 'metaLabel', title: 'Meta label', type: 'string'},
        {name: 'searchText', title: 'Search text', type: 'string'},
        {name: 'viewAriaLabel', title: 'View ARIA label', type: 'string'},
        {name: 'contactHref', title: 'Contact URL', type: 'string'},
      ],
    }),
  ],
  preview: {
    select: {title: 'title', subtitle: 'imageCaption', media: 'image'},
    prepare: ({title, subtitle, media}) => ({title: title || 'Product card', subtitle, media}),
  },
});
