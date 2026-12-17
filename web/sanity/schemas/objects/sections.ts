import {defineField, defineType} from 'sanity';
import {commonFields, items, sectionItem} from './section-shared';

function section(name: string, title: string, fields: ReturnType<typeof defineField>[] = []) {
  return defineType({
    name,
    title,
    type: 'object',
    fields: [...commonFields, ...fields],
    preview: {select: {title: 'heading', subtitle: 'eyebrow'}},
  });
}

export {sectionItem};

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
  defineField({name: 'consentText', title: 'Consent text (v2.3)', type: 'text', rows: 3}),
  defineField({
    name: 'fields',
    title: 'Fields',
    type: 'array',
    of: [{type: 'string'}],
    options: {list: ['name', 'company', 'email', 'phone', 'country', 'productInterest', 'quantity', 'message']},
    initialValue: ['name', 'company', 'email', 'phone', 'country', 'productInterest', 'quantity', 'message'],
  }),
  defineField({name: 'requireCompany', title: 'Require company', type: 'boolean', initialValue: false}),
  defineField({
    name: 'countrySource',
    title: 'Country source',
    type: 'string',
    options: {list: ['select', 'text'], layout: 'radio'},
    initialValue: 'text',
  }),
  defineField({
    name: 'consentLabel',
    title: 'Consent label',
    type: 'text',
    rows: 3,
    validation: (rule) => rule.required(),
  }),
  defineField({name: 'formNote', title: 'Form note', type: 'text', rows: 2}),
  defineField({name: 'responsePromise', title: 'Response promise', type: 'string'}),
  defineField({name: 'successInline', title: 'Inline success', type: 'boolean', initialValue: true}),
  defineField({
    name: 'errorMessages',
    title: 'Error messages',
    type: 'object',
    fields: [
      {name: 'required', title: 'Required', type: 'localizedTextRequired'},
      {name: 'email', title: 'Email', type: 'localizedTextRequired'},
      {name: 'server', title: 'Server', type: 'localizedTextRequired'},
    ],
  }),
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
