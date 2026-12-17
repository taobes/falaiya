import {defineField, defineType} from 'sanity';

export const imageWithAlt = (name = 'image', required = true) =>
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
        validation: (rule) => (required ? rule.required() : rule),
      }),
      // v2.5 (addendum 2.1): optional figcaption. Never substitute for alt.
      defineField({name: 'caption', title: 'Caption', type: 'string'}),
      // v2.7: reference markup carries the declared image box size.
      defineField({name: 'width', title: 'Width', type: 'number'}),
      defineField({name: 'height', title: 'Height', type: 'number'}),
    ],
  });

export const portableBody = defineField({
  name: 'body',
  title: 'Body',
  type: 'array',
  of: [
    {
      type: 'block',
      styles: [
        {title: 'Normal', value: 'normal'},
        {title: 'Body large', value: 'bodyLarge'},
        {title: 'Small note', value: 'smallNote'},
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
    // v2.5 (addendum 2.2): content tables are only allowed inside rich text.
    {type: 'richTable'},
  ],
});

/**
 * Common fields shared by every pageSection variant (spec 2.2 plus the
 * background/spacing fields referenced by 2.11).
 */
export function sectionBase(options: {headingRequired?: boolean; headingMax?: number} = {}) {
  const headingMax = options.headingMax ?? 90;
  return [
    defineField({name: 'enabled', title: 'Enabled', type: 'boolean', initialValue: true}),
    defineField({name: 'anchorId', title: 'Anchor ID', type: 'slug'}),
    defineField({name: 'eyebrow', title: 'Eyebrow', type: 'string', validation: (rule) => rule.max(40).warning()}),
    defineField({
      name: 'heading',
      title: 'Heading',
      type: 'string',
      // v2.7: the reference markup wraps long headings into `headingLines`
      // (one line per <br>), so a section is complete with either field.
      validation: (rule) => {
        const required = rule.custom((value, context) => {
          if (value) return true;
          const parent = context.parent as {headingLines?: unknown[]} | undefined;
          if (Array.isArray(parent?.headingLines) && parent.headingLines.length > 0) return true;
          return options.headingRequired ? 'Required' : true;
        });
        return options.headingRequired ? required.max(headingMax) : required.max(headingMax).warning();
      },
    }),
    defineField({
      name: 'subheading',
      title: 'Subheading',
      type: 'text',
      rows: 2,
      validation: (rule) => rule.max(240).warning(),
    }),
    // v2.6: optional line arrays preserve the reference <br> breaks without
    // introducing raw HTML.
    defineField({
      name: 'headingLines',
      title: 'Heading lines',
      type: 'array',
      of: [{type: 'string'}],
      description: 'When set, each item renders on its own line (<br>) instead of the single-line heading.',
      validation: (rule) => rule.max(4),
    }),
    defineField({
      name: 'subheadingLines',
      title: 'Subheading lines',
      type: 'array',
      of: [{type: 'string'}],
      description: 'When set, each item renders on its own line (<br>) instead of the single-line subheading.',
      validation: (rule) => rule.max(4),
    }),
    defineField({
      name: 'background',
      title: 'Background',
      type: 'string',
      description: 'Layout hint from spec 2.11. The renderer maps it to the existing site.css section classes.',
      options: {list: ['default', 'pale', 'dark']},
      initialValue: 'default',
    }),
    defineField({
      name: 'spacing',
      title: 'Spacing',
      type: 'string',
      description: 'Layout hint from spec 2.11.',
      options: {list: ['compact', 'normal', 'spacious']},
      initialValue: 'normal',
    }),
  ];
}

/** Existing block base (v2.3) — unchanged field set, plus the v2.4 layout hints. */
export const commonFields = [
  ...sectionBase(),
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

export function items(min: number, max: number) {
  return defineField({
    name: 'items',
    title: 'Items',
    type: 'array',
    of: [{type: 'sectionItem'}],
    validation: (rule) => rule.min(min).max(max),
  });
}
