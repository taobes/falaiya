import {defineField, defineType} from 'sanity';

const imageWithAlt = (name = 'image') =>
  defineField({
    name,
    title: 'Image',
    type: 'image',
    options: {hotspot: true},
    fields: [
      defineField({
        name: 'alt',
        title: 'Alt text',
        type: 'string',
        validation: (rule) => rule.required(),
      }),
    ],
  });

const portableBody = defineField({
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
      lists: [
        {title: 'Bullet', value: 'bullet'},
        {title: 'Numbered', value: 'number'},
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
});

const commonFields = [
  defineField({name: 'enabled', title: 'Enabled', type: 'boolean', initialValue: true}),
  defineField({name: 'anchorId', title: 'Anchor ID', type: 'slug'}),
  defineField({name: 'eyebrow', title: 'Eyebrow', type: 'string', validation: (rule) => rule.max(40).warning()}),
  defineField({name: 'heading', title: 'Heading', type: 'string', validation: (rule) => rule.max(90).warning()}),
  defineField({name: 'subheading', title: 'Subheading', type: 'text', rows: 2, validation: (rule) => rule.max(240).warning()}),
  portableBody,
  imageWithAlt(),
  defineField({name: 'cta', title: 'CTA', type: 'cta'}),
];

export const sectionItem = defineType({
  name: 'sectionItem',
  title: 'Section item',
  type: 'object',
  fields: [
    defineField({name: 'title', title: 'Title', type: 'string'}),
    defineField({name: 'description', title: 'Description', type: 'text', rows: 2}),
    defineField({name: 'value', title: 'Value', type: 'string'}),
    defineField({name: 'suffix', title: 'Suffix', type: 'string'}),
    defineField({name: 'label', title: 'Label', type: 'string'}),
    defineField({name: 'quote', title: 'Quote', type: 'text', rows: 2}),
    defineField({name: 'author', title: 'Author', type: 'string'}),
    defineField({name: 'company', title: 'Company', type: 'string'}),
    defineField({name: 'country', title: 'Country', type: 'string'}),
    defineField({name: 'question', title: 'Question', type: 'string'}),
    defineField({name: 'answer', title: 'Answer', type: 'text', rows: 2}),
    defineField({name: 'name', title: 'Name', type: 'string'}),
    defineField({name: 'image', title: 'Image', type: 'image', fields: [{name: 'alt', type: 'string', title: 'Alt text'}]}),
    defineField({name: 'url', title: 'URL', type: 'url'}),
  ],
});

function section(name: string, title: string, fields: ReturnType<typeof defineField>[] = []) {
  return defineType({
    name,
    title,
    type: 'object',
    fields: [...commonFields, ...fields],
    preview: {select: {title: 'heading', subtitle: 'eyebrow'}},
  });
}

const items = (min: number, max: number) =>
  defineField({
    name: 'items',
    title: 'Items',
    type: 'array',
    of: [{type: 'sectionItem'}],
    validation: (rule) => rule.min(min).max(max),
  });

export const hero = section('hero', 'Hero');
export const pageHeader = section('pageHeader', 'Page header', [
  defineField({name: 'breadcrumbAuto', title: 'Automatic breadcrumb', type: 'boolean', initialValue: true}),
]);
export const statsBar = section('statsBar', 'Stats bar', [items(3, 4)]);
export const featureGrid = section('featureGrid', 'Feature grid', [
  items(3, 6),
  defineField({name: 'columns', title: 'Columns', type: 'number', options: {list: [3, 4]}}),
]);
export const splitImageText = section('splitImageText', 'Split image + text', [
  defineField({
    name: 'imagePosition',
    title: 'Image position',
    type: 'string',
    options: {list: ['left', 'right'], layout: 'radio'},
  }),
  defineField({name: 'bullets', title: 'Bullets', type: 'array', of: [{type: 'string'}]}),
]);
export const productGrid = section('productGrid', 'Product grid', [
  defineField({
    name: 'source',
    title: 'Source',
    type: 'string',
    options: {list: ['manual', 'category', 'featured'], layout: 'radio'},
    initialValue: 'category',
  }),
  defineField({name: 'products', title: 'Products', type: 'array', of: [{type: 'reference', to: [{type: 'product'}]}]}),
  defineField({name: 'categoryKey', title: 'Category key', type: 'string'}),
  defineField({name: 'limit', title: 'Limit', type: 'number', validation: (rule) => rule.min(3).max(12)}),
  defineField({name: 'columns', title: 'Columns', type: 'number', options: {list: [3, 4]}}),
]);
export const categoryGrid = section('categoryGrid', 'Category grid', [
  defineField({name: 'categoryKeys', title: 'Category keys', type: 'array', of: [{type: 'string'}]}),
  defineField({name: 'columns', title: 'Columns', type: 'number', options: {list: [2, 3, 4]}}),
]);
export const productSpecTable = section('productSpecTable', 'Product spec table', [
  defineField({name: 'familyRef', title: 'Product family', type: 'reference', to: [{type: 'productFamily'}]}),
  defineField({name: 'specKeys', title: 'Spec keys', type: 'array', of: [{type: 'string'}]}),
]);
export const gallery = section('gallery', 'Gallery', [
  defineField({
    name: 'images',
    title: 'Images',
    type: 'array',
    of: [{type: 'image', options: {hotspot: true}, fields: [{name: 'alt', type: 'string', title: 'Alt text'}]}],
    validation: (rule) => rule.min(3).max(12),
  }),
  defineField({name: 'layout', title: 'Layout', type: 'string', options: {list: ['grid', 'carousel']}}),
]);
export const processSteps = section('processSteps', 'Process steps', [items(3, 6)]);
export const certBadges = section('certBadges', 'Certification badges', [items(1, 8)]);
export const testimonial = section('testimonial', 'Testimonial', [items(1, 3)]);
export const logoWall = section('logoWall', 'Logo wall', [
  items(4, 12),
  defineField({name: 'columns', title: 'Columns', type: 'number', options: {list: [4, 5, 6]}}),
]);
export const richText = section('richText', 'Rich text');
export const faqAccordion = section('faqAccordion', 'FAQ accordion', [items(3, 12)]);
export const ctaBanner = section('ctaBanner', 'CTA banner');
export const blogTeaser = section('blogTeaser', 'Blog teaser', [
  defineField({name: 'limit', title: 'Limit', type: 'number', validation: (rule) => rule.min(3).max(6)}),
  defineField({name: 'categoryKey', title: 'Category key', type: 'string'}),
]);
export const enquiryForm = section('enquiryForm', 'Enquiry form', [
  defineField({name: 'consentText', title: 'Consent text', type: 'text', rows: 3, validation: (rule) => rule.required()}),
  defineField({name: 'fields', title: 'Field configuration', type: 'object', fields: [{name: 'note', title: 'Note', type: 'text'}]}),
]);
export const contactChannels = section('contactChannels', 'Contact channels', [
  defineField({name: 'channels', title: 'Channels', type: 'array', of: [{type: 'sectionItem'}], validation: (rule) => rule.min(1)}),
  defineField({name: 'mapEmbedUrl', title: 'Map embed URL', type: 'url'}),
]);

export const sectionTypes = [
  hero,
  pageHeader,
  statsBar,
  featureGrid,
  splitImageText,
  productGrid,
  categoryGrid,
  productSpecTable,
  gallery,
  processSteps,
  certBadges,
  testimonial,
  logoWall,
  richText,
  faqAccordion,
  ctaBanner,
  blogTeaser,
  enquiryForm,
  contactChannels,
];
