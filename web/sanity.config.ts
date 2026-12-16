import {defineConfig} from 'sanity';
import {structureTool} from 'sanity/structure';
import {presentationTool, defineLocations} from 'sanity/presentation';
import {visionTool} from '@sanity/vision';
import {documentInternationalization} from '@sanity/document-internationalization';
import {schemaTypes} from './sanity/schemas';
import {LANGUAGES} from './sanity/schemas/lib/validation';

const projectId =
  process.env.NEXT_PUBLIC_SANITY_PROJECT_ID || process.env.SANITY_PROJECT_ID || 'placeholder';
const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || process.env.SANITY_DATASET || 'production';
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

const prefix = (language?: string) => (language === 'ru' ? '/ru' : language === 'ar' ? '/ar' : '');

const pageLocations = defineLocations({
  select: {title: 'title', slug: 'slug.current', language: 'language', pageType: 'pageType'},
  resolve: (doc) => ({
    locations: doc
      ? [
          {
            title: doc.title || 'Page',
            href:
              doc.pageType === 'home'
                ? prefix(doc.language) || '/'
                : `${prefix(doc.language)}/${doc.slug ?? ''}`,
          },
        ]
      : [],
  }),
});

const productCategoryLocations = defineLocations({
  select: {title: 'title', slug: 'slug.current', language: 'language'},
  resolve: (doc) => ({
    locations: doc
      ? [{title: doc.title || 'Product category', href: `${prefix(doc.language)}/products/${doc.slug ?? ''}`}]
      : [],
  }),
});

const blogPostLocations = defineLocations({
  select: {title: 'title', slug: 'slug.current', language: 'language'},
  resolve: (doc) => ({
    locations: doc
      ? [{title: doc.title || 'Blog post', href: `${prefix(doc.language)}/blog/${doc.slug ?? ''}`}]
      : [],
  }),
});

export default defineConfig({
  name: 'flaia',
  title: 'Flaia Content Studio',
  basePath: '/studio',
  projectId,
  dataset,
  plugins: [
    structureTool({
      structure: (S) =>
        S.list()
          .title('Content')
          .items([
            S.listItem()
              .title('Site settings')
              .child(S.document().schemaType('siteSettings').documentId('siteSettings')),
            S.divider(),
            ...S.documentTypeListItems().filter(
              (item) => !['siteSettings'].includes(item.getId() ?? ''),
            ),
          ]),
    }),
    presentationTool({
      previewUrl: {
        initial: siteUrl,
        previewMode: {enable: '/api/draft', disable: '/api/disable-draft'},
      },
      resolve: {
        locations: {
          page: pageLocations,
          productCategory: productCategoryLocations,
          blogPost: blogPostLocations,
        },
      },
    }),
    visionTool(),
    documentInternationalization({
      supportedLanguages: LANGUAGES.map(({id, title}) => ({id, title})),
      schemaTypes: ['page', 'product', 'productCategory', 'blogPost', 'blogCategory'],
    }),
  ],
  schema: {types: schemaTypes},
});
