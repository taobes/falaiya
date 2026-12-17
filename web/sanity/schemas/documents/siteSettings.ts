import {defineField, defineType} from 'sanity';
import {hrefField} from '../lib/links';

export const siteSettings = defineType({
  name: 'siteSettings',
  title: 'Site settings / 站点设置',
  type: 'document',
  fields: [
    defineField({
      name: 'brandName',
      title: 'Brand name',
      type: 'localizedStringRequired',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'legalName',
      title: 'Legal name',
      type: 'string',
      initialValue: 'Hainan Flaia Industry Co., Ltd.',
      readOnly: true,
      validation: (rule) => rule.required(),
    }),
    defineField({name: 'logo', title: 'Logo', type: 'image', validation: (rule) => rule.required()}),
    defineField({name: 'logoDark', title: 'Logo (dark)', type: 'image'}),
    defineField({name: 'favicon', title: 'Favicon', type: 'image'}),
    defineField({name: 'tagline', title: 'Tagline', type: 'localizedString'}),
    defineField({
      name: 'email',
      title: 'Contact email',
      type: 'string',
      initialValue: 'sales@flaiafood.com',
      validation: (rule) =>
        rule
          .required()
          .email()
          .custom((value) =>
            typeof value === 'string' && value.toLowerCase().endsWith('@flaiafood.com')
              ? true
              : 'Use an @flaiafood.com address (D04).',
          ),
    }),
    defineField({name: 'phone', title: 'Phone', type: 'string', validation: (rule) => rule.required()}),
    defineField({name: 'whatsapp', title: 'WhatsApp', type: 'string'}),
    defineField({name: 'address', title: 'Address', type: 'localizedTextRequired', validation: (rule) => rule.required()}),
    defineField({name: 'businessHours', title: 'Business hours', type: 'localizedString'}),
    defineField({
      name: 'socialLinks',
      title: 'Social links',
      type: 'array',
      description: 'D08: an empty URL renders a non-clickable placeholder instead of hiding the item.',
      of: [
        {
          type: 'object',
          name: 'siteSocialLink',
          fields: [
            defineField({
              name: 'platform',
              title: 'Platform',
              type: 'string',
              options: {list: ['linkedin', 'facebook', 'instagram', 'youtube', 'x', 'wechat', 'whatsapp']},
            }),
            defineField({name: 'label', title: 'Label', type: 'localizedStringRequired'}),
            defineField({name: 'url', title: 'URL', type: 'url'}),
            defineField({name: 'enabled', title: 'Enabled', type: 'boolean', initialValue: true}),
            defineField({name: 'order', title: 'Order', type: 'number'}),
          ],
          preview: {select: {title: 'platform', subtitle: 'url'}},
        },
      ],
    }),
    defineField({
      name: 'contactChannels',
      title: 'Contact channels',
      type: 'array',
      description: 'Fallback source for contactAside and contactGrid (spec 2.12).',
      of: [
        {
          type: 'object',
          name: 'siteContactChannel',
          fields: [
            defineField({
              name: 'type',
              title: 'Type',
              type: 'string',
              options: {list: ['email', 'phone', 'whatsapp', 'wechat']},
            }),
            defineField({name: 'label', title: 'Label', type: 'localizedStringRequired'}),
            defineField({name: 'value', title: 'Value', type: 'string'}),
            defineField({name: 'href', title: 'URL', type: 'string'}),
          ],
          preview: {select: {title: 'type', subtitle: 'value'}},
        },
      ],
    }),
    defineField({
      name: 'inquiryRecipients',
      title: 'Inquiry recipients',
      type: 'array',
      of: [{type: 'string'}],
      initialValue: ['sales@flaiafood.com'],
      validation: (rule) => rule.required().min(1).max(3),
    }),
    defineField({name: 'autoReplySubject', title: 'Auto-reply subject', type: 'localizedStringRequired'}),
    defineField({name: 'autoReplyBody', title: 'Auto-reply body', type: 'localizedTextRequired'}),
    defineField({
      name: 'navItems',
      title: 'Navigation',
      type: 'array',
      of: [
        {
          type: 'object',
          name: 'navItem',
          fields: [
            {name: 'label', title: 'Label', type: 'localizedStringRequired'},
            {name: 'pageRef', title: 'Page', type: 'reference', to: [{type: 'page'}]},
            hrefField({title: 'Site path or URL'}),
            {name: 'children', title: 'Children', type: 'array', of: [{type: 'localizedLink'}], validation: (rule) => rule.max(8)},
          ],
        },
      ],
      validation: (rule) => rule.required().min(1).max(7),
    }),
    defineField({
      name: 'headerCta',
      title: 'Header CTA',
      type: 'object',
      fields: [
        {name: 'label', title: 'Label', type: 'localizedStringRequired'},
        {name: 'href', title: 'URL', type: 'string'},
      ],
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'footerColumns',
      title: 'Footer columns',
      type: 'array',
      of: [
        {
          type: 'object',
          name: 'footerColumn',
          fields: [
            {name: 'title', title: 'Title', type: 'localizedStringRequired'},
            {name: 'links', title: 'Links', type: 'array', of: [{type: 'localizedLink'}], validation: (rule) => rule.max(8)},
          ],
        },
      ],
      validation: (rule) => rule.required().min(2).max(4),
    }),
    defineField({
      name: 'legalLinks',
      title: 'Legal links',
      type: 'array',
      of: [{type: 'localizedLink'}],
      validation: (rule) => rule.required().min(1),
    }),
    defineField({name: 'copyright', title: 'Copyright', type: 'localizedString'}),
    defineField({name: 'defaultSeo', title: 'Default SEO', type: 'seo', validation: (rule) => rule.required()}),
    defineField({
      name: 'announcement',
      title: 'Announcement',
      type: 'object',
      fields: [
        {name: 'enabled', title: 'Enabled', type: 'boolean', initialValue: false},
        {name: 'text', title: 'Text', type: 'localizedStringRequired'},
        {name: 'link', title: 'Link', type: 'string'},
        {name: 'startAt', title: 'Start at', type: 'datetime'},
        {name: 'endAt', title: 'End at', type: 'datetime'},
      ],
    }),
    defineField({name: 'siteStartYear', title: 'Site start year', type: 'number'}),
  ],
  preview: {prepare: () => ({title: 'Site settings'})},
});
