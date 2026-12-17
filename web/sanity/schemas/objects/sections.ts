import {defineField, defineType} from 'sanity';
import {commonFields, imageWithAlt, items, sectionItem} from './section-shared';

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

export const hero = section('hero', 'Hero', [
  // v2.6: section-level label and second banner button.
  defineField({name: 'ariaLabel', title: 'Section ARIA label', type: 'string'}),
  defineField({name: 'bodyLines', title: 'Body lines', type: 'array', of: [{type: 'string'}]}),
  defineField({name: 'secondaryCta', title: 'Secondary CTA', type: 'cta'}),
  // v2.5 (addendum 3.1)
  defineField({
    name: 'variant',
    title: 'Variant',
    type: 'string',
    options: {list: ['single', 'carousel'], layout: 'radio'},
    initialValue: 'single',
  }),
  defineField({
    name: 'slides',
    title: 'Slides',
    type: 'array',
    validation: (rule) => rule.max(6),
    of: [
      {
        type: 'object',
        name: 'heroSlide',
        fields: [
          defineField({
            name: 'image',
            title: 'Image',
            type: 'image',
            options: {hotspot: true},
            validation: (rule) => rule.required(),
            fields: [
              // v2.7: reference hero markup carries alt and explicit box size
              // on the image itself.
              {name: 'alt', type: 'string', title: 'Alt text'},
              {name: 'width', type: 'number', title: 'Width'},
              {name: 'height', type: 'number', title: 'Height'},
            ],
          }),
          defineField({name: 'alt', title: 'Alt text', type: 'string', validation: (rule) => rule.required()}),
          defineField({name: 'label', title: 'Label', type: 'string', validation: (rule) => rule.required()}),
          defineField({name: 'ariaLabel', title: 'Slide ARIA label', type: 'string'}),
          defineField({name: 'dotAriaLabel', title: 'Dot ARIA label', type: 'string'}),
        ],
        preview: {select: {title: 'label', media: 'image'}},
      },
    ],
  }),
  defineField({
    name: 'controls',
    title: 'Carousel controls',
    type: 'object',
    fields: [
      {name: 'prevLabel', title: 'Previous label', type: 'string'},
      {name: 'nextLabel', title: 'Next label', type: 'string'},
      {name: 'playLabel', title: 'Play label', type: 'string'},
      {name: 'pauseLabel', title: 'Pause label', type: 'string'},
      {name: 'dotsLabel', title: 'Dots label', type: 'string'},
      {name: 'artLabel', title: 'Art label', type: 'string'},
      {name: 'statusLabel', title: 'Status label', type: 'string'},
    ],
  }),
]);
export const pageHeader = section('pageHeader', 'Page header', [
  defineField({name: 'breadcrumbAuto', title: 'Automatic breadcrumb', type: 'boolean', initialValue: true}),
  // v2.6: three reference header shapes and explicit breadcrumb trail.
  defineField({
    name: 'variant',
    title: 'Variant',
    type: 'string',
    options: {list: ['intro', 'innerBanner'], layout: 'radio'},
    initialValue: 'intro',
  }),
  defineField({
    name: 'breadcrumbs',
    title: 'Breadcrumb items',
    type: 'array',
    of: [
      {
        type: 'object',
        name: 'pageBreadcrumbItem',
        fields: [
          {name: 'label', title: 'Label', type: 'string'},
          {name: 'href', title: 'URL', type: 'string'},
        ],
        preview: {select: {title: 'label', subtitle: 'href'}},
      },
    ],
  }),
  defineField({name: 'showBreadcrumbs', title: 'Show breadcrumbs', type: 'boolean', initialValue: true}),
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
  // v2.5 (addendum 3.3)
  defineField({
    name: 'variant',
    title: 'Variant',
    type: 'string',
    options: {list: ['default', 'homeCompany', 'aboutSupply', 'qualitySupport'], layout: 'radio'},
    initialValue: 'default',
  }),
  imageWithAlt('secondaryImage', false),
  // v2.6: reference paragraphs that are not portable-text body (body-large and
  // the scope note beside a heading).
  defineField({name: 'leadParagraph', title: 'Lead paragraph', type: 'text', rows: 3}),
  defineField({name: 'paragraphs', title: 'Paragraphs', type: 'array', of: [{type: 'text'}]}),
  defineField({name: 'scopeNote', title: 'Scope note', type: 'text', rows: 3}),
]);
export const productGrid = section('productGrid', 'Product grid', [
  defineField({
    name: 'source',
    title: 'Source',
    type: 'string',
    options: {list: ['manual', 'category', 'featured'], layout: 'radio'},
    initialValue: 'category',
  }),
  defineField({
    name: 'products',
    title: 'Products',
    type: 'array',
    of: [{type: 'reference', to: [{type: 'product'}]}, {type: 'productCard'}],
  }),
  defineField({name: 'categoryKey', title: 'Category key', type: 'string'}),
  defineField({name: 'limit', title: 'Limit', type: 'number', validation: (rule) => rule.min(3).max(12)}),
  defineField({name: 'columns', title: 'Columns', type: 'number', options: {list: [3, 4]}}),
  // v2.5 (addendum 4) — catalog variant for the product index page.
  defineField({
    name: 'variant',
    title: 'Variant',
    type: 'string',
    options: {list: ['cards', 'catalog', 'homeFeatured'], layout: 'radio'},
    initialValue: 'cards',
  }),
  // v2.6: headings, card labels, and empty state for the three grid shapes.
  defineField({name: 'title', title: 'Title', type: 'string'}),
  defineField({name: 'summary', title: 'Summary', type: 'text', rows: 2}),
  defineField({name: 'emptyTitle', title: 'Empty title', type: 'string'}),
  defineField({name: 'emptyBody', title: 'Empty body', type: 'text', rows: 2}),
  defineField({name: 'emptyCta', title: 'Empty CTA label', type: 'string'}),
  defineField({name: 'viewLabel', title: 'Card view label', type: 'string'}),
  defineField({name: 'cardCtaLabel', title: 'Card enquiry label', type: 'string'}),
  defineField({name: 'metaLabel', title: 'Card meta label', type: 'string'}),
  defineField({
    name: 'directory',
    title: 'Directory',
    type: 'object',
    fields: [
      {name: 'heading', title: 'Heading', type: 'string'},
      {name: 'mobileSummary', title: 'Mobile summary', type: 'string'},
      {name: 'ariaLabel', title: 'ARIA label', type: 'string'},
      {
        name: 'items',
        title: 'Items',
        type: 'array',
        of: [
          {
            type: 'object',
            name: 'directoryItem',
            fields: [
              {name: 'familyRef', title: 'Product family', type: 'reference', to: [{type: 'productFamily'}]},
              {name: 'label', title: 'Label', type: 'string'},
              {name: 'badge', title: 'Badge', type: 'string'},
              {name: 'href', title: 'URL', type: 'string'},
            ],
          },
        ],
      },
    ],
  }),
  defineField({
    name: 'filters',
    title: 'Filters',
    type: 'object',
    fields: [
      {name: 'searchLabel', title: 'Search label', type: 'string'},
      {name: 'searchPlaceholder', title: 'Search placeholder', type: 'string'},
      {name: 'applicationLabel', title: 'Application label', type: 'string'},
      {name: 'allApplicationsLabel', title: 'All applications label', type: 'string'},
      {name: 'resetLabel', title: 'Reset label', type: 'string'},
      {
        name: 'options',
        title: 'Application options',
        type: 'array',
        of: [
          {
            type: 'object',
            name: 'catalogApplicationOption',
            fields: [
              {name: 'value', title: 'Value', type: 'string'},
              {name: 'label', title: 'Label', type: 'string'},
            ],
          },
        ],
      },
    ],
  }),
  defineField({name: 'resultCountLabel', title: 'Result count label', type: 'string'}),
  defineField({
    name: 'sidebar',
    title: 'Sidebar',
    type: 'object',
    fields: [
      {name: 'heading', title: 'Heading', type: 'string'},
      {name: 'body', title: 'Body', type: 'text', rows: 2},
      {name: 'ctaLabel', title: 'CTA label', type: 'string'},
      {name: 'ctaHref', title: 'CTA URL', type: 'string'},
      {name: 'email', title: 'Email', type: 'string'},
    ],
  }),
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
    of: [
      {
        type: 'image',
        options: {hotspot: true},
        fields: [
          {name: 'alt', type: 'string', title: 'Alt text'},
          // v2.5 (addendum 2.1)
          {name: 'caption', type: 'string', title: 'Caption'},
        ],
      },
    ],
    validation: (rule) => rule.min(2).max(12),
  }),
  defineField({name: 'layout', title: 'Layout', type: 'string', options: {list: ['grid', 'carousel']}}),
  // v2.6: the about/quality pages use a two-figure row.
  defineField({
    name: 'variant',
    title: 'Variant',
    type: 'string',
    options: {list: ['grid', 'two'], layout: 'radio'},
    initialValue: 'grid',
  }),
]);
export const processSteps = section('processSteps', 'Process steps', [items(3, 6)]);
export const certBadges = section('certBadges', 'Certification badges', [items(1, 8)]);
export const testimonial = section('testimonial', 'Testimonial', [items(1, 3)]);
export const logoWall = section('logoWall', 'Logo wall', [
  items(4, 12),
  defineField({name: 'columns', title: 'Columns', type: 'number', options: {list: [4, 5, 6]}}),
]);
export const richText = section('richText', 'Rich text', [
  // v2.6: reference containers: editorial article, content-grid column.
  defineField({
    name: 'variant',
    title: 'Variant',
    type: 'string',
    options: {list: ['default', 'editorial', 'contentGrid'], layout: 'radio'},
    initialValue: 'default',
  }),
  defineField({name: 'scopeNote', title: 'Scope note', type: 'text', rows: 3}),
  defineField({name: 'table', title: 'Table', type: 'richTable'}),
  defineField({
    name: 'listClass',
    title: 'List style',
    type: 'string',
    options: {list: ['default', 'benefit'], layout: 'radio'},
    initialValue: 'default',
  }),
  // v2.6: reference legal article removes the default section top padding.
  defineField({name: 'flushTop', title: 'Remove top padding', type: 'boolean', initialValue: false}),
]);
export const faqAccordion = section('faqAccordion', 'FAQ accordion', [
  // v2.7: reference product pages ship two questions; 3 was never a site rule.
  items(2, 12),
  // v2.5 (addendum 3.3)
  defineField({
    name: 'variant',
    title: 'Variant',
    type: 'string',
    options: {list: ['default', 'homeBand'], layout: 'radio'},
    initialValue: 'default',
  }),
]);
export const ctaBanner = section('ctaBanner', 'CTA banner');
export const blogTeaser = section('blogTeaser', 'Blog teaser', [
  defineField({name: 'limit', title: 'Limit', type: 'number', validation: (rule) => rule.min(3).max(6)}),
  defineField({name: 'categoryKey', title: 'Category key', type: 'string'}),
  // v2.5 (addendum 3.3)
  defineField({
    name: 'variant',
    title: 'Variant',
    type: 'string',
    options: {list: ['default', 'homeBand'], layout: 'radio'},
    initialValue: 'default',
  }),
  defineField({name: 'readMoreLabel', title: 'Read more label', type: 'string'}),
  defineField({
    name: 'posts',
    title: 'Posts',
    type: 'array',
    of: [{type: 'reference', to: [{type: 'blogPost'}]}],
  }),
]);
export const enquiryForm = section('enquiryForm', 'Enquiry form', [
  defineField({name: 'consentText', title: 'Consent text (v2.3)', type: 'text', rows: 3}),
  defineField({
    name: 'fields',
    title: 'Fields',
    type: 'array',
    of: [{type: 'string'}],
    options: {
      list: ['name', 'company', 'email', 'phone', 'country', 'productInterest', 'request', 'quantity', 'message'],
    },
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
  // v2.5 (addendum 8): option lists for the three selects.
  defineField({
    name: 'options',
    title: 'Option lists',
    type: 'object',
    fields: [
      {
        name: 'products',
        title: 'Products',
        type: 'array',
        of: [
          {
            type: 'object',
            name: 'formProductOption',
            fields: [
              {name: 'value', title: 'Value', type: 'string'},
              {name: 'label', title: 'Label', type: 'string'},
            ],
          },
        ],
      },
      {
        name: 'requests',
        title: 'Request types',
        type: 'array',
        of: [
          {
            type: 'object',
            name: 'formRequestOption',
            fields: [
              {name: 'value', title: 'Value', type: 'string'},
              {name: 'label', title: 'Label', type: 'string'},
            ],
          },
        ],
      },
      {
        name: 'applications',
        title: 'Applications',
        type: 'array',
        of: [
          {
            type: 'object',
            name: 'formApplicationOption',
            fields: [
              {name: 'value', title: 'Value', type: 'string'},
              {name: 'label', title: 'Label', type: 'string'},
            ],
          },
        ],
      },
    ],
  }),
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
