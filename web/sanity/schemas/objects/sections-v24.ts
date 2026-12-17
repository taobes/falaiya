import {defineField, defineType} from 'sanity';
import {hrefField} from '../lib/links';
import {sectionBase} from './section-shared';

/**
 * v2.4 pageSection variants (spec 2.11). These are additional object types
 * under the existing `pageSection` umbrella — no new top-level document types.
 */
function sectionV24(
  name: string,
  title: string,
  fields: ReturnType<typeof defineField>[],
  options: {headingRequired?: boolean; headingMax?: number} = {},
) {
  return defineType({
    name,
    title,
    type: 'object',
    fields: [...sectionBase(options), ...fields],
    preview: {select: {title: 'heading', subtitle: 'eyebrow'}},
  });
}

const familyRef = (name = 'familyRef', title = 'Product family') =>
  defineField({name, title, type: 'reference', to: [{type: 'productFamily'}]});

const linkChoice = [
  defineField({name: 'familyRef', title: 'Product family', type: 'reference', to: [{type: 'productFamily'}]}),
  hrefField({title: 'Site path or URL'}),
];

/* ------------------------------------------------------------------ */
/* 2.11.1 Product category blocks                                      */
/* ------------------------------------------------------------------ */

export const familyMenu = sectionV24('familyMenu', 'Family menu', [
  defineField({
    name: 'items',
    title: 'Family groups',
    type: 'array',
    validation: (rule) => rule.required().min(1),
    of: [
      {
        type: 'object',
        name: 'familyMenuItem',
        fields: [
          familyRef(),
          defineField({name: 'labelOverride', title: 'Label override', type: 'string'}),
          // v2.6: direct family links have no children and need their own ARIA label.
          defineField({
            name: 'display',
            title: 'Display',
            type: 'string',
            options: {list: ['group', 'direct'], layout: 'radio'},
            initialValue: 'group',
          }),
          defineField({name: 'ariaLabel', title: 'ARIA label', type: 'string'}),
          defineField({name: 'href', title: 'URL (direct items)', type: 'string'}),
          defineField({name: 'title', title: 'Direct link title', type: 'string'}),
          defineField({name: 'countAriaLabel', title: 'Count ARIA label', type: 'string'}),
          defineField({name: 'familyKey', title: 'Family key', type: 'string'}),
          defineField({name: 'open', title: 'Open by default', type: 'boolean', initialValue: false}),
          defineField({
            name: 'children',
            title: 'Children (one level)',
            type: 'array',
            of: [
              {
                type: 'object',
                name: 'familyMenuChild',
                fields: [
                  familyRef(),
                  defineField({name: 'labelOverride', title: 'Label override', type: 'string'}),
                  hrefField({title: 'Site path or URL'}),
                ],
              },
            ],
            validation: (rule) => rule.max(12),
          }),
        ],
        preview: {select: {title: 'labelOverride'}},
      },
    ],
  }),
  defineField({name: 'activeKey', title: 'Active key', type: 'string'}),
  defineField({name: 'sticky', title: 'Sticky', type: 'boolean', initialValue: false}),
  // v2.6: the same menu renders as a mobile <details> or a sidebar <nav>.
  defineField({name: 'variant', title: 'Variant', type: 'string', options: {list: ['sidebar', 'mobile'], layout: 'radio'}, initialValue: 'sidebar'}),
  defineField({name: 'summaryLabel', title: 'Mobile summary label', type: 'string'}),
  defineField({name: 'ariaLabel', title: 'Navigation ARIA label', type: 'string'}),
]);

export const rangeSidebar = sectionV24(
  'rangeSidebar',
  'Range sidebar',
  [
    defineField({
      name: 'groups',
      title: 'Groups',
      type: 'array',
      validation: (rule) => rule.required().min(1).max(8),
      of: [
        {
          type: 'object',
          name: 'rangeGroup',
          fields: [
            defineField({name: 'title', title: 'Title', type: 'string', validation: (rule) => rule.required()}),
            defineField({
              name: 'links',
              title: 'Links',
              type: 'array',
              validation: (rule) => rule.required().min(1).max(12),
              of: [
                {
                  type: 'object',
                  name: 'rangeLink',
                  fields: [
                    defineField({name: 'label', title: 'Label', type: 'string', validation: (rule) => rule.required()}),
                    ...linkChoice,
                  ],
                  preview: {select: {title: 'label'}},
                },
              ],
            }),
          ],
          preview: {select: {title: 'title'}},
        },
      ],
    }),
    defineField({name: 'collapsible', title: 'Collapsible', type: 'boolean', initialValue: false}),
    defineField({name: 'defaultOpenKeys', title: 'Default open keys', type: 'array', of: [{type: 'string'}]}),
  ],
);

export const sidebarContact = sectionV24('sidebarContact', 'Sidebar contact', [
  // v2.6: catalog/product sidebars render a compact button-only variant.
  defineField({name: 'variant', title: 'Variant', type: 'string', options: {list: ['full', 'compact'], layout: 'radio'}, initialValue: 'full'}),
  defineField({name: 'body', title: 'Body', type: 'text', rows: 2}),
  defineField({name: 'personName', title: 'Person name', type: 'string'}),
  defineField({name: 'personRole', title: 'Person role', type: 'string'}),
  defineField({
    name: 'avatar',
    title: 'Avatar',
    type: 'image',
    options: {hotspot: true},
    fields: [{name: 'alt', type: 'string', title: 'Alt text'}],
  }),
  defineField({name: 'email', title: 'Email', type: 'string'}),
  defineField({name: 'phone', title: 'Phone', type: 'string'}),
  defineField({name: 'whatsapp', title: 'WhatsApp', type: 'string'}),
  defineField({name: 'ctaLabel', title: 'CTA label', type: 'string'}),
  defineField({name: 'ctaHref', title: 'CTA URL', type: 'string'}),
  defineField({
    name: 'fallbackToSiteSettings',
    title: 'Fallback to site settings',
    type: 'boolean',
    initialValue: true,
  }),
]);

export const productSummaryGrid = sectionV24('productSummaryGrid', 'Product summary grid', [
  defineField({
    name: 'source',
    title: 'Source',
    type: 'string',
    options: {list: ['auto', 'manual'], layout: 'radio'},
    initialValue: 'auto',
    description: 'Render mode hint; the reference markup does not print a source line.',
  }),
  defineField({
    name: 'families',
    title: 'Families',
    type: 'array',
    of: [{type: 'reference', to: [{type: 'productFamily'}]}],
    validation: (rule) =>
      rule.max(24).custom((value, context) => {
        if (context.document?.source === 'manual' && (!Array.isArray(value) || value.length < 2)) {
          return 'Select at least two families when the source is manual.';
        }
        return true;
      }),
  }),
  defineField({
    name: 'showFields',
    title: 'Show fields',
    type: 'array',
    of: [{type: 'string'}],
    options: {list: ['image', 'model', 'grade', 'moq', 'cert']},
    initialValue: ['image', 'model', 'grade', 'moq', 'cert'],
  }),
  defineField({name: 'columns', title: 'Columns', type: 'number', options: {list: [2, 3, 4]}}),
  defineField({name: 'emptyText', title: 'Empty text', type: 'string'}),
  // v2.6: the product summary block on every product category page.
  defineField({
    name: 'media',
    title: 'Main image',
    type: 'image',
    options: {hotspot: true},
    fields: [
      {name: 'alt', title: 'Alt text', type: 'string'},
      {name: 'caption', title: 'Caption', type: 'string'},
      {name: 'width', title: 'Width', type: 'number'},
      {name: 'height', title: 'Height', type: 'number'},
    ],
  }),
  defineField({name: 'brandLabel', title: 'Brand label', type: 'string'}),
  defineField({name: 'fullName', title: 'Full product name', type: 'string'}),
  defineField({name: 'identityTag', title: 'Identity tag', type: 'string'}),
  defineField({name: 'focus', title: 'Selection focus', type: 'text', rows: 2}),
  defineField({
    name: 'facts',
    title: 'Selection facts',
    type: 'array',
    of: [
      {
        type: 'object',
        name: 'summaryFact',
        fields: [
          {name: 'label', title: 'Label', type: 'string'},
          {name: 'value', title: 'Value', type: 'string'},
          {
            name: 'links',
            title: 'Links',
            type: 'array',
            of: [
              {
                type: 'object',
                name: 'summaryFactLink',
                fields: [
                  {name: 'label', title: 'Label', type: 'string'},
                  {name: 'href', title: 'URL', type: 'string'},
                ],
              },
            ],
          },
        ],
        preview: {select: {title: 'label', subtitle: 'value'}},
      },
    ],
  }),
  defineField({name: 'primaryCta', title: 'Primary CTA', type: 'cta'}),
  defineField({name: 'secondaryCta', title: 'Secondary CTA', type: 'cta'}),
  defineField({
    name: 'shortcuts',
    title: 'Gallery shortcuts',
    type: 'array',
    of: [
      {
        type: 'object',
        name: 'summaryShortcut',
        fields: [
          {name: 'href', title: 'URL', type: 'string'},
          {name: 'ariaLabel', title: 'ARIA label', type: 'string'},
          {name: 'image', title: 'Image', type: 'image', fields: [
            {name: 'alt', title: 'Alt text', type: 'string'},
            {name: 'width', title: 'Width', type: 'number'},
            {name: 'height', title: 'Height', type: 'number'},
          ]},
          {name: 'width', title: 'Width', type: 'number'},
          {name: 'height', title: 'Height', type: 'number'},
        ],
        preview: {select: {title: 'ariaLabel'}},
      },
    ],
  }),
  defineField({name: 'galleryCta', title: 'Gallery link', type: 'cta'}),
]);

export const productSelectionFacts = sectionV24('productSelectionFacts', 'Product selection facts', [
  defineField({
    name: 'items',
    title: 'Facts',
    type: 'array',
    validation: (rule) => rule.required().min(3).max(8),
    of: [
      {
        type: 'object',
        name: 'selectionFact',
        fields: [
          defineField({name: 'factLabel', title: 'Label', type: 'string', validation: (rule) => rule.required()}),
          defineField({name: 'factValue', title: 'Value', type: 'string', validation: (rule) => rule.required()}),
          defineField({name: 'note', title: 'Note', type: 'string'}),
        ],
        preview: {select: {title: 'factLabel', subtitle: 'factValue'}},
      },
    ],
  }),
  defineField({name: 'layout', title: 'Layout', type: 'string', options: {list: ['list', 'grid']}}),
]);

export const specGroups = sectionV24('specGroups', 'Spec groups', [
  defineField({
    name: 'source',
    title: 'Source',
    type: 'string',
    options: {list: ['auto', 'manual'], layout: 'radio'},
    initialValue: 'auto',
    description: 'Render mode hint; the reference markup does not print a source line.',
  }),
  defineField({
    name: 'familyRefs',
    title: 'Product families',
    type: 'array',
    of: [{type: 'reference', to: [{type: 'productFamily'}]}],
    validation: (rule) => rule.max(24),
  }),
  defineField({
    name: 'groups',
    title: 'Manual groups',
    type: 'array',
    of: [
      {
        type: 'object',
        name: 'specGroup',
        fields: [
          // v2.7: the first reference group is unlabelled and groups are not
          // keyed in the markup; keys stay for locale pairing when present.
          defineField({name: 'groupKey', title: 'Group key', type: 'string'}),
          defineField({name: 'groupLabel', title: 'Group label', type: 'string'}),
          // v2.6: per-group table label and note in the reference markup.
          defineField({name: 'ariaLabel', title: 'Table ARIA label', type: 'string'}),
          defineField({name: 'note', title: 'Note', type: 'text', rows: 2}),
          defineField({
            name: 'columns',
            title: 'Columns',
            type: 'array',
            validation: (rule) => rule.min(2).max(8),
            of: [
              {
                type: 'object',
                name: 'specColumn',
                fields: [
                  defineField({name: 'key', title: 'Key', type: 'string'}),
                  defineField({name: 'label', title: 'Label', type: 'string', validation: (rule) => rule.required()}),
                ],
                preview: {select: {title: 'label'}},
              },
            ],
          }),
          defineField({
            name: 'rows',
            title: 'Rows',
            type: 'array',
            of: [
              {
                type: 'object',
                name: 'specRow',
                fields: [defineField({name: 'cells', title: 'Cells', type: 'array', of: [{type: 'string'}]})],
              },
            ],
          }),
        ],
        preview: {select: {title: 'groupLabel'}},
      },
    ],
  }),
  defineField({name: 'showUnit', title: 'Show unit', type: 'boolean', initialValue: true}),
  defineField({name: 'note', title: 'Note', type: 'text', rows: 2}),
  defineField({name: 'headingLevel', title: 'Group heading level', type: 'string', options: {list: ['h2', 'h3']}, initialValue: 'h3'}),
  // v2.5 (addendum 5)
  defineField({
    name: 'variant',
    title: 'Variant',
    type: 'string',
    options: {list: ['default', 'contentGrid'], layout: 'radio'},
    initialValue: 'default',
  }),
]);

export const applicationTable = sectionV24('applicationTable', 'Application table', [
  defineField({
    name: 'columns',
    title: 'Column labels',
    type: 'object',
    fields: [
      defineField({name: 'industryLabel', title: 'Industry column', type: 'string', validation: (rule) => rule.required()}),
      defineField({name: 'dosage', title: 'Dosage column', type: 'string'}),
      defineField({name: 'functionLabel', title: 'Function column', type: 'string', validation: (rule) => rule.required()}),
    ],
  }),
  defineField({
    name: 'rows',
    title: 'Rows',
    type: 'array',
    validation: (rule) => rule.min(1).max(20),
    of: [
      {
        type: 'object',
        name: 'applicationRow',
        fields: [
          defineField({name: 'industryKey', title: 'Industry key', type: 'string'}),
          defineField({name: 'industryLabel', title: 'Industry label', type: 'string', validation: (rule) => rule.required()}),
          defineField({name: 'dosage', title: 'Dosage', type: 'string', validation: (rule) => rule.required()}),
          defineField({name: 'functionLabel', title: 'Function label', type: 'string', validation: (rule) => rule.required()}),
        ],
        preview: {select: {title: 'industryLabel', subtitle: 'functionLabel'}},
      },
    ],
  }),
  defineField({name: 'showDosageUnit', title: 'Show dosage unit', type: 'boolean', initialValue: true}),
  // v2.6: the reference table has an h3 subheading and a region label.
  defineField({name: 'ariaLabel', title: 'Table ARIA label', type: 'string'}),
  // v2.5 (addendum 5)
  defineField({name: 'intro', title: 'Intro', type: 'text', rows: 2}),
  defineField({
    name: 'links',
    title: 'Application links',
    type: 'array',
    of: [
      {
        type: 'object',
        name: 'applicationLink',
        fields: [
          defineField({name: 'label', title: 'Label', type: 'string', validation: (rule) => rule.required()}),
          defineField({name: 'href', title: 'URL', type: 'string', validation: (rule) => rule.required()}),
        ],
        preview: {select: {title: 'label', subtitle: 'href'}},
      },
    ],
  }),
]);

export const documentTable = sectionV24('documentTable', 'Document table', [
  // v2.5 (addendum 5): `link` mode renders the reference enquiry links.
  defineField({
    name: 'mode',
    title: 'Mode',
    type: 'string',
    options: {list: ['file', 'link'], layout: 'radio'},
    initialValue: 'file',
  }),
  // v2.6: intro paragraph and region label around the document table.
  defineField({name: 'intro', title: 'Intro', type: 'text', rows: 2}),
  defineField({name: 'ariaLabel', title: 'Table ARIA label', type: 'string'}),
  defineField({
    name: 'columns',
    title: 'Column labels',
    type: 'object',
    fields: [
      {name: 'documentLabel', title: 'Document column', type: 'string'},
      {name: 'purposeLabel', title: 'Purpose column', type: 'string'},
      {name: 'enquiryLabel', title: 'Enquiry column', type: 'string'},
    ],
  }),
  defineField({
    name: 'rows',
    title: 'Rows',
    type: 'array',
    validation: (rule) => rule.min(1).max(12),
    of: [
      {
        type: 'object',
        name: 'documentRow',
        fields: [
          defineField({
            name: 'docType',
            title: 'Document type',
            type: 'string',
            options: {list: ['TDS', 'MSDS', 'Spec', 'COA', 'Brochure']},
            description: 'Optional grouping label; the reference table lists the document by label.',
          }),
          defineField({name: 'label', title: 'Label', type: 'string', validation: (rule) => rule.required()}),
          defineField({name: 'purpose', title: 'Purpose', type: 'text', rows: 2}),
          defineField({
            name: 'file',
            title: 'File',
            type: 'file',
            description: 'Required in file mode; link mode uses href instead.',
            options: {accept: 'application/pdf'},
          }),
          defineField({name: 'fileMeta', title: 'File meta', type: 'string'}),
          defineField({name: 'requiresLogin', title: 'Requires login', type: 'boolean', initialValue: false}),
          defineField({name: 'href', title: 'Link URL', type: 'string'}),
          defineField({name: 'linkLabel', title: 'Link label', type: 'string'}),
        ],
        preview: {select: {title: 'label', subtitle: 'docType'}},
      },
    ],
  }),
]);

export const ingredientGallery = sectionV24('ingredientGallery', 'Ingredient gallery', [
  defineField({
    name: 'images',
    title: 'Images',
    type: 'array',
    validation: (rule) => rule.required().min(1).max(12),
    of: [
      {
        type: 'object',
        name: 'galleryImage',
        fields: [
          defineField({
            name: 'image',
            title: 'Image',
            type: 'image',
            options: {hotspot: true},
            fields: [
              {name: 'alt', type: 'string', title: 'Alt text'},
              {name: 'caption', type: 'string', title: 'Caption'},
              {name: 'width', type: 'number', title: 'Width'},
              {name: 'height', type: 'number', title: 'Height'},
            ],
          }),
          // v2.7: reference gallery figures carry a stable DOM id.
          defineField({name: 'id', title: 'Anchor id', type: 'string'}),
          defineField({name: 'alt', title: 'Alt text', type: 'string', validation: (rule) => rule.required()}),
          defineField({name: 'caption', title: 'Caption', type: 'string'}),
        ],
        preview: {select: {title: 'caption', media: 'image'}},
      },
    ],
  }),
  defineField({name: 'layout', title: 'Layout', type: 'string', options: {list: ['grid', 'masonry', 'slider']}}),
  defineField({name: 'columns', title: 'Columns', type: 'number', options: {list: [2, 3, 4]}}),
  // v2.5 (addendum 5)
  defineField({
    name: 'variant',
    title: 'Variant',
    type: 'string',
    options: {list: ['grid', 'single'], layout: 'radio'},
    initialValue: 'grid',
  }),
  // v2.6: gallery region label for the product Images section.
  defineField({name: 'ariaLabel', title: 'Region ARIA label', type: 'string'}),
]);

export const relatedProducts = sectionV24('relatedProducts', 'Related products', [
  defineField({
    name: 'families',
    title: 'Families',
    type: 'array',
    of: [{type: 'reference', to: [{type: 'productFamily'}]}],
    validation: (rule) => rule.max(8),
  }),
  // v2.6: cards keep the page's verbatim title/labels next to the reference.
  defineField({
    name: 'products',
    title: 'Products',
    type: 'array',
    of: [{type: 'reference', to: [{type: 'product'}]}, {type: 'productCard'}],
    validation: (rule) => rule.max(8),
  }),
  defineField({name: 'columns', title: 'Columns', type: 'number', options: {list: [2, 3, 4]}}),
  defineField({name: 'ctaLabel', title: 'CTA label', type: 'string'}),
  // v2.5 (addendum 5)
  defineField({name: 'intro', title: 'Intro', type: 'string'}),
  // v2.6: the reference "Full product range" action and per-card label.
  defineField({name: 'ctaHref', title: 'CTA URL', type: 'string'}),
  defineField({name: 'viewLabel', title: 'Card view label', type: 'string'}),
]);

/* ------------------------------------------------------------------ */
/* 2.11.2 Application blocks                                           */
/* ------------------------------------------------------------------ */

export const applicationHero = sectionV24(
  'applicationHero',
  'Application hero',
  [
    defineField({name: 'kicker', title: 'Kicker', type: 'string'}),
    defineField({name: 'subtitle', title: 'Subtitle', type: 'text', rows: 2}),
    defineField({
      name: 'image',
      title: 'Image',
      type: 'image',
      options: {hotspot: true},
      fields: [defineField({name: 'alt', title: 'Alt text', type: 'string', validation: (rule) => rule.required()})],
    }),
    // v2.6: D08 placeholder keeps the reference scene slot when no photo exists.
    defineField({
      name: 'placeholder',
      title: 'Image placeholder',
      type: 'object',
      fields: [
        {name: 'file', title: 'Reference file name', type: 'string'},
        {name: 'alt', title: 'Image alt text', type: 'string'},
        {name: 'ariaLabel', title: 'ARIA label', type: 'string'},
        {name: 'title', title: 'Title', type: 'string'},
        {name: 'description', title: 'Description', type: 'string'},
        {name: 'note', title: 'Note', type: 'string'},
      ],
    }),
    defineField({name: 'overlayOpacity', title: 'Overlay opacity', type: 'number', validation: (rule) => rule.min(0).max(80)}),
    defineField({name: 'breadcrumbAuto', title: 'Automatic breadcrumb', type: 'boolean', initialValue: true}),
    // v2.5 (addendum 6)
    defineField({
      name: 'breadcrumbItems',
      title: 'Breadcrumb items',
      type: 'array',
      of: [
        {
          type: 'object',
          name: 'breadcrumbItem',
          fields: [
            defineField({name: 'label', title: 'Label', type: 'string', validation: (rule) => rule.required()}),
            defineField({name: 'href', title: 'URL', type: 'string'}),
          ],
          preview: {select: {title: 'label', subtitle: 'href'}},
        },
      ],
    }),
    defineField({name: 'introBody', title: 'Intro body', type: 'text', rows: 3}),
  ],
  {headingRequired: true},
);

export const applicationIntroVisual = sectionV24('applicationIntroVisual', 'Application intro visual', [
  defineField({
    name: 'body',
    title: 'Body',
    type: 'array',
    of: [{type: 'block', styles: [{title: 'Normal', value: 'normal'}, {title: 'H2', value: 'h2'}, {title: 'H3', value: 'h3'}], lists: [{title: 'Bullet', value: 'bullet'}], marks: {decorators: [{title: 'Strong', value: 'strong'}, {title: 'Italic', value: 'em'}]}}],
    validation: (rule) => rule.required(),
  }),
  defineField({
    name: 'image',
    title: 'Image',
    type: 'image',
    options: {hotspot: true},
    fields: [{name: 'alt', type: 'string', title: 'Alt text'}],
  }),
  defineField({name: 'imagePosition', title: 'Image position', type: 'string', options: {list: ['left', 'right']}}),
  defineField({name: 'caption', title: 'Caption', type: 'string'}),
]);

export const applicationImageSlot = sectionV24(
  'applicationImageSlot',
  'Application image slot',
  [
    defineField({
      name: 'image',
      title: 'Image',
      type: 'image',
      options: {hotspot: true},
      validation: (rule) => rule.required(),
    }),
    defineField({name: 'alt', title: 'Alt text', type: 'string', validation: (rule) => rule.required()}),
    defineField({name: 'caption', title: 'Caption', type: 'string'}),
    defineField({name: 'ratio', title: 'Ratio', type: 'string', options: {list: ['16:9', '4:3', '1:1']}}),
    defineField({name: 'lazy', title: 'Lazy load', type: 'boolean', initialValue: true}),
  ],
);

export const applicationPoints = sectionV24('applicationPoints', 'Application points', [
  // v2.6: about uses numbered spans; application pages use a section wrapper.
  defineField({name: 'numbered', title: 'Numbered', type: 'boolean', initialValue: false}),
  defineField({name: 'showHeading', title: 'Show section heading', type: 'boolean', initialValue: false}),
  defineField({
    name: 'items',
    title: 'Points',
    type: 'array',
    validation: (rule) => rule.required().min(3).max(8),
    of: [
      {
        type: 'object',
        name: 'applicationPoint',
        fields: [
          defineField({name: 'icon', title: 'Icon', type: 'string'}),
          defineField({name: 'index', title: 'Index label', type: 'string'}),
          defineField({name: 'title', title: 'Title', type: 'string', validation: (rule) => rule.required()}),
          defineField({name: 'description', title: 'Description', type: 'text', rows: 2, validation: (rule) => rule.required()}),
        ],
        preview: {select: {title: 'title'}},
      },
    ],
  }),
  // v2.5 (addendum 6): selection block rendered inside the points section.
  defineField({
    name: 'selection',
    title: 'Selection',
    type: 'object',
    fields: [
      {name: 'title', title: 'Title', type: 'string'},
      {name: 'intro', title: 'Intro', type: 'text', rows: 2},
      {
        name: 'columns',
        title: 'Columns',
        type: 'array',
        of: [
          {
            type: 'object',
            name: 'applicationSelectionColumn',
            fields: [
              {name: 'key', title: 'Key', type: 'string'},
              {name: 'label', title: 'Label', type: 'string'},
            ],
          },
        ],
      },
      {
        name: 'rows',
        title: 'Rows',
        type: 'array',
        of: [
          {
            type: 'object',
            name: 'applicationSelectionRow',
            fields: [{name: 'cells', title: 'Cells', type: 'array', of: [{type: 'string'}]}],
          },
        ],
      },
      {
        name: 'links',
        title: 'Links',
        type: 'array',
        of: [
          {
            type: 'object',
            name: 'applicationSelectionLink',
            fields: [
              {name: 'label', title: 'Label', type: 'string'},
              {name: 'href', title: 'URL', type: 'string'},
            ],
          },
        ],
      },
    ],
  }),
]);

export const applicationSelection = sectionV24('applicationSelection', 'Application selection', [
  defineField({name: 'headingLevel', title: 'Heading level', type: 'string', options: {list: ['h2', 'h3']}, initialValue: 'h3'}),
  defineField({name: 'intro', title: 'Intro', type: 'text', rows: 2}),
  defineField({
    name: 'families',
    title: 'Families',
    type: 'array',
    of: [{type: 'reference', to: [{type: 'productFamily'}]}],
    validation: (rule) => rule.max(6),
  }),
  defineField({
    name: 'criteria',
    title: 'Criteria',
    type: 'array',
    validation: (rule) => rule.min(1).max(5),
    of: [
      {
        type: 'object',
        name: 'selectionCriterion',
        fields: [
          defineField({name: 'label', title: 'Label', type: 'string', validation: (rule) => rule.required()}),
          defineField({name: 'description', title: 'Description', type: 'string'}),
        ],
        preview: {select: {title: 'label'}},
      },
    ],
  }),
  defineField({name: 'ctaLabel', title: 'CTA label', type: 'string'}),
  // v2.5 (addendum 6)
  defineField({name: 'table', title: 'Selection table', type: 'richTable'}),
]);

export const briefPanel = sectionV24(
  'briefPanel',
  'Brief panel',
  [
    defineField({name: 'headingLevel', title: 'Heading level', type: 'string', options: {list: ['h2', 'h3']}, initialValue: 'h3'}),
    defineField({name: 'ctaArrow', title: 'CTA arrow', type: 'boolean', initialValue: true}),
    defineField({name: 'body', title: 'Body', type: 'text', rows: 2}),
    defineField({name: 'ctaLabel', title: 'CTA label', type: 'string', validation: (rule) => rule.required()}),
    defineField({name: 'ctaHref', title: 'CTA URL', type: 'string'}),
    defineField({name: 'emailFallback', title: 'Email fallback', type: 'string'}),
    defineField({name: 'showFormAnchor', title: 'Show form anchor', type: 'boolean', initialValue: true}),
    // v2.5 (addendum 6)
    defineField({name: 'note', title: 'Note', type: 'string'}),
    defineField({name: 'href', title: 'CTA URL', type: 'string', description: 'Defaults to /contact?application={slug}.'}),
  ],
  {headingRequired: true},
);

export const numberRow = sectionV24('numberRow', 'Number row', [
  defineField({name: 'headingLevel', title: 'Heading level', type: 'string', options: {list: ['h2', 'h3']}, initialValue: 'h2'}),
  // v2.5 (addendum 6): `process` renders span + h3 + p steps.
  defineField({
    name: 'variant',
    title: 'Variant',
    type: 'string',
    options: {list: ['stats', 'process'], layout: 'radio'},
    initialValue: 'stats',
  }),
  defineField({
    name: 'items',
    title: 'Items',
    type: 'array',
    validation: (rule) => rule.required().min(2).max(4),
    of: [
      {
        type: 'object',
        name: 'numberRowItem',
        fields: [
          // v2.7: `process` steps use index/title/description; `stats` keeps
          // value/suffix/label. `title` is the required field in both variants.
          defineField({name: 'value', title: 'Value', type: 'number'}),
          defineField({name: 'suffix', title: 'Suffix', type: 'string'}),
          defineField({name: 'label', title: 'Label', type: 'string'}),
          // v2.5 (addendum 6)
          {name: 'index', title: 'Index label', type: 'string'},
          {name: 'title', title: 'Title', type: 'string', validation: (rule) => rule.required()},
          {name: 'description', title: 'Description', type: 'text', rows: 2},
        ],
        preview: {select: {title: 'label', subtitle: 'value'}},
      },
    ],
  }),
  defineField({name: 'note', title: 'Note', type: 'string'}),
]);

/* ------------------------------------------------------------------ */
/* 2.11.3 Blog blocks                                                  */
/* ------------------------------------------------------------------ */

export const blogLayout = sectionV24(
  'blogLayout',
  'Blog layout',
  [
    defineField({
      name: 'layout',
      title: 'Layout',
      type: 'string',
      options: {list: ['withSidebar', 'full'], layout: 'radio'},
      initialValue: 'withSidebar',
      validation: (rule) => rule.required(),
    }),
    defineField({name: 'sidebarPosition', title: 'Sidebar position', type: 'string', options: {list: ['right', 'left']}, initialValue: 'right'}),
    defineField({name: 'gap', title: 'Gap', type: 'string', options: {list: ['sm', 'md', 'lg']}}),
  ],
);

export const blogSidebar = sectionV24('blogSidebar', 'Blog sidebar', [
  defineField({name: 'sticky', title: 'Sticky', type: 'boolean', initialValue: true}),
  defineField({
    name: 'blocks',
    title: 'Blocks',
    type: 'array',
    of: [{type: 'string'}],
    options: {list: ['blogCategories', 'blogFilterList', 'sidebarContact', 'ctaBanner', 'newsletter']},
    validation: (rule) => rule.required().min(1).max(4),
  }),
  // v2.5 (addendum 7)
  defineField({
    name: 'sidebarContact',
    title: 'Sidebar contact',
    type: 'object',
    fields: [
      {name: 'heading', title: 'Heading', type: 'string'},
      {name: 'body', title: 'Body', type: 'text', rows: 2},
      {name: 'ctaLabel', title: 'CTA label', type: 'string'},
      {name: 'ctaHref', title: 'CTA URL', type: 'string'},
    ],
  }),
]);

export const blogCategories = sectionV24('blogCategories', 'Blog categories', [
  defineField({name: 'ariaLabel', title: 'Group ARIA label', type: 'string'}),
  defineField({
    name: 'items',
    title: 'Categories',
    type: 'array',
    of: [
      {
        type: 'object',
        name: 'blogCategoryItem',
        fields: [
          defineField({name: 'categoryKey', title: 'Category key', type: 'string', validation: (rule) => rule.required()}),
          defineField({name: 'label', title: 'Label', type: 'string', validation: (rule) => rule.required()}),
        ],
        preview: {select: {title: 'label'}},
      },
    ],
  }),
  defineField({name: 'showCounts', title: 'Show counts', type: 'boolean', initialValue: true}),
  defineField({name: 'activeStyle', title: 'Active style', type: 'string', options: {list: ['underline', 'pill']}}),
]);

export const blogList = sectionV24('blogList', 'Blog list', [
  // v2.6: list heading, result count text and per-item action label.
  defineField({name: 'title', title: 'Title', type: 'string'}),
  defineField({name: 'countLabel', title: 'Count label', type: 'string'}),
  defineField({name: 'readMoreLabel', title: 'Read more label', type: 'string'}),
  defineField({name: 'pageSize', title: 'Page size', type: 'number', validation: (rule) => rule.min(6).max(12)}),
  defineField({name: 'sort', title: 'Sort', type: 'string', options: {list: ['newest', 'oldest']}}),
  defineField({name: 'showExcerpt', title: 'Show excerpt', type: 'boolean', initialValue: true}),
  defineField({name: 'showMeta', title: 'Show meta', type: 'boolean', initialValue: true}),
  defineField({name: 'emptyTitle', title: 'Empty title', type: 'string', validation: (rule) => rule.required()}),
  defineField({name: 'emptyBody', title: 'Empty body', type: 'text', rows: 2}),
  defineField({
    name: 'emptyCta',
    title: 'Empty CTA',
    type: 'object',
    fields: [
      defineField({name: 'label', title: 'Label', type: 'string', validation: (rule) => rule.required()}),
      defineField({name: 'href', title: 'URL', type: 'string'}),
    ],
  }),
  defineField({name: 'columns', title: 'Columns', type: 'number', options: {list: [1, 2, 3]}}),
]);

export const blogFilterList = sectionV24('blogFilterList', 'Blog filter list', [
  defineField({
    name: 'filters',
    title: 'Filters',
    type: 'array',
    validation: (rule) => rule.max(3),
    of: [
      {
        type: 'object',
        name: 'blogFilter',
        fields: [
          defineField({name: 'type', title: 'Type', type: 'string', options: {list: ['category', 'year', 'tag']}}),
          defineField({name: 'label', title: 'Label', type: 'string', validation: (rule) => rule.required()}),
        ],
        preview: {select: {title: 'label', subtitle: 'type'}},
      },
    ],
  }),
  defineField({name: 'showSearch', title: 'Show search', type: 'boolean', initialValue: false}),
  defineField({name: 'searchPlaceholder', title: 'Search placeholder', type: 'string'}),
  defineField({name: 'resultCountTpl', title: 'Result count template', type: 'string'}),
]);

export const articleMeta = defineType({
  name: 'articleMeta',
  title: 'Article meta',
  type: 'object',
  fields: [
    defineField({name: 'showAuthor', title: 'Show author', type: 'boolean', initialValue: true}),
    defineField({name: 'showDate', title: 'Show date', type: 'boolean', initialValue: true}),
    defineField({name: 'showReadingTime', title: 'Show reading time', type: 'boolean', initialValue: false}),
    defineField({name: 'showCategory', title: 'Show category', type: 'boolean', initialValue: true}),
    defineField({name: 'bylineOverride', title: 'Byline override', type: 'string'}),
  ],
});

/* ------------------------------------------------------------------ */
/* 2.11.4 Contact blocks                                               */
/* ------------------------------------------------------------------ */

export const contactAside = sectionV24('contactAside', 'Contact aside', [
  defineField({name: 'body', title: 'Body', type: 'text', rows: 2}),
  defineField({name: 'hours', title: 'Hours', type: 'string'}),
  defineField({name: 'address', title: 'Address', type: 'text', rows: 3}),
  defineField({name: 'mapEmbedUrl', title: 'Map embed URL', type: 'url'}),
  defineField({
    name: 'channels',
    title: 'Channels',
    type: 'array',
    of: [
      {
        type: 'object',
        name: 'contactAsideChannel',
        fields: [
          defineField({name: 'type', title: 'Type', type: 'string', options: {list: ['email', 'phone', 'whatsapp', 'wechat']}}),
          defineField({name: 'label', title: 'Label', type: 'string', validation: (rule) => rule.required()}),
          defineField({name: 'value', title: 'Value', type: 'string'}),
          defineField({name: 'href', title: 'URL', type: 'string'}),
        ],
        preview: {select: {title: 'label', subtitle: 'value'}},
      },
    ],
  }),
  // v2.5 (addendum 8)
  defineField({name: 'smallNote', title: 'Small note', type: 'text', rows: 2}),
]);

export const socialBlock = sectionV24('socialBlock', 'Social block', [
  defineField({
    name: 'items',
    title: 'Social links',
    type: 'array',
    of: [
      {
        type: 'object',
        name: 'socialItem',
        fields: [
          defineField({
            name: 'platform',
            title: 'Platform',
            type: 'string',
            options: {list: ['linkedin', 'facebook', 'instagram', 'youtube', 'x', 'wechat', 'whatsapp']},
          }),
          defineField({name: 'label', title: 'Label', type: 'string', validation: (rule) => rule.required()}),
          defineField({name: 'url', title: 'URL', type: 'url'}),
          defineField({name: 'enabled', title: 'Enabled', type: 'boolean', initialValue: true}),
        ],
        preview: {select: {title: 'label', subtitle: 'platform'}},
      },
    ],
  }),
  defineField({name: 'iconStyle', title: 'Icon style', type: 'string', options: {list: ['outline', 'solid']}}),
]);

export const contactGrid = sectionV24('contactGrid', 'Contact grid', [
  defineField({name: 'columns', title: 'Columns', type: 'number', options: {list: [1, 2, 3]}}),
  defineField({
    name: 'items',
    title: 'Items',
    type: 'array',
    // v2.7: the contact page renders the aside + enquiry form variant and has
    // no item tiles, so items are optional there.
    validation: (rule) => rule.max(6),
    of: [
      {
        type: 'object',
        name: 'contactGridItem',
        fields: [
          defineField({name: 'icon', title: 'Icon', type: 'string'}),
          defineField({name: 'title', title: 'Title', type: 'string', validation: (rule) => rule.required()}),
          defineField({
            name: 'lines',
            title: 'Lines',
            type: 'array',
            of: [{type: 'string'}],
            validation: (rule) => rule.required().min(1).max(4),
          }),
          defineField({name: 'href', title: 'URL', type: 'string'}),
        ],
        preview: {select: {title: 'title'}},
      },
    ],
  }),
  defineField({name: 'showAddressBlock', title: 'Show address block', type: 'boolean', initialValue: true}),
  // v2.5 (addendum 8): single container with aside + form.
  defineField({
    name: 'variant',
    title: 'Variant',
    type: 'string',
    options: {list: ['grid', 'contactPage'], layout: 'radio'},
    initialValue: 'grid',
  }),
  defineField({
    name: 'aside',
    title: 'Aside',
    type: 'object',
    fields: [
      {name: 'heading', title: 'Heading', type: 'string'},
      {name: 'body', title: 'Body', type: 'text', rows: 2},
      {name: 'hours', title: 'Hours', type: 'string'},
      {name: 'address', title: 'Address', type: 'text', rows: 3},
      {
        name: 'channels',
        title: 'Channels',
        type: 'array',
        of: [
          {
            type: 'object',
            name: 'contactGridChannel',
            fields: [
              {name: 'type', title: 'Type', type: 'string'},
              {name: 'label', title: 'Label', type: 'string'},
              {name: 'value', title: 'Value', type: 'string'},
              {name: 'href', title: 'URL', type: 'string'},
              {name: 'emailDisplay', title: 'Email link label', type: 'string'},
              {name: 'lines', title: 'Lines', type: 'array', of: [{type: 'string'}]},
            ],
          },
        ],
      },
      {name: 'smallNote', title: 'Small note', type: 'text', rows: 2},
      {name: 'mapEmbedUrl', title: 'Map embed URL', type: 'url'},
      // v2.6: the reference address uses explicit <br> lines.
      {name: 'addressLines', title: 'Address lines', type: 'array', of: [{type: 'string'}]},
      {name: 'socialDataKey', title: 'Social block data key', type: 'string'},
      {name: 'emailDisplay', title: 'Email link label', type: 'string'},
    ],
  }),
  defineField({
    name: 'form',
    title: 'Form',
    type: 'object',
    fields: [
      {name: 'heading', title: 'Heading', type: 'string'},
      {name: 'fields', title: 'Fields', type: 'array', of: [{type: 'string'}]},
      {
        name: 'requestOptions',
        title: 'Request options',
        type: 'array',
        of: [
          {
            type: 'object',
            name: 'contactRequestOption',
            fields: [
              {name: 'value', title: 'Value', type: 'string'},
              {name: 'label', title: 'Label', type: 'string'},
            ],
          },
        ],
      },
      {
        name: 'productOptions',
        title: 'Product options',
        type: 'array',
        of: [
          {
            type: 'object',
            name: 'contactProductOption',
            fields: [
              {name: 'value', title: 'Value', type: 'string'},
              {name: 'label', title: 'Label', type: 'string'},
            ],
          },
        ],
      },
      {
        name: 'applicationOptions',
        title: 'Application options',
        type: 'array',
        of: [
          {
            type: 'object',
            name: 'contactApplicationOption',
            fields: [
              {name: 'value', title: 'Value', type: 'string'},
              {name: 'label', title: 'Label', type: 'string'},
            ],
          },
        ],
      },
      {name: 'consentLabel', title: 'Consent label', type: 'text', rows: 3},
      {name: 'consentHref', title: 'Consent link URL', type: 'string'},
      {name: 'formNote', title: 'Form note', type: 'string'},
      // v2.6: per-field labels/placeholders, submit label and consent sentence.
      {
        name: 'fieldDefinitions',
        title: 'Field definitions',
        type: 'array',
        of: [
          {
            type: 'object',
            name: 'contactFieldDefinition',
            fields: [
              {name: 'key', title: 'Field key', type: 'string'},
              {name: 'label', title: 'Label', type: 'string'},
              {name: 'placeholder', title: 'Placeholder', type: 'string'},
              {name: 'type', title: 'Input type', type: 'string'},
              {name: 'required', title: 'Required', type: 'boolean'},
              {name: 'full', title: 'Full width', type: 'boolean'},
              {name: 'rows', title: 'Textarea rows', type: 'number'},
              {name: 'optionsKey', title: 'Options list', type: 'string'},
              {name: 'emptyOption', title: 'Add empty option', type: 'boolean'},
              {name: 'autocomplete', title: 'Autocomplete token', type: 'string'},
              {name: 'maxlength', title: 'Max length', type: 'number'},
              {name: 'tabindex', title: 'Tab index', type: 'number'},
            ],
          },
        ],
      },
      {name: 'submitLabel', title: 'Submit label', type: 'string'},
      {name: 'submitArrow', title: 'Submit arrow', type: 'boolean', initialValue: true},
      {name: 'emptyOptionLabel', title: 'Empty option label', type: 'string'},
      {name: 'consentBefore', title: 'Consent text before link', type: 'string'},
      {name: 'consentLinkLabel', title: 'Consent link label', type: 'string'},
      {name: 'consentAfter', title: 'Consent text after link', type: 'string'},
      {name: 'honeypotLabel', title: 'Honeypot label', type: 'string'},
      {name: 'statusId', title: 'Status element ID', type: 'string'},
      {name: 'responsePromise', title: 'Response promise', type: 'string'},
      {name: 'successInline', title: 'Inline success', type: 'boolean'},
    ],
  }),
]);

export const sectionTypesV24 = [
  familyMenu,
  rangeSidebar,
  sidebarContact,
  productSummaryGrid,
  productSelectionFacts,
  specGroups,
  applicationTable,
  documentTable,
  ingredientGallery,
  relatedProducts,
  applicationHero,
  applicationIntroVisual,
  applicationImageSlot,
  applicationPoints,
  applicationSelection,
  briefPanel,
  numberRow,
  blogLayout,
  blogSidebar,
  blogCategories,
  blogList,
  blogFilterList,
  contactAside,
  socialBlock,
  contactGrid,
];
