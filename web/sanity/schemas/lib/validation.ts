export const LANGUAGES = [
  {id: 'en', title: 'English'},
  {id: 'ru', title: 'Русский'},
  {id: 'ar', title: 'العربية'},
] as const;

export const LANGUAGE_OPTIONS = LANGUAGES.map(({id, title}) => ({title, value: id}));

const RESERVED_SLUGS = new Set([
  'studio',
  'api',
  '_next',
  'sitemap',
  'sitemap.xml',
  'robots.txt',
  'thank-you',
  '404',
]);

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function validateSlug(value: unknown): true | string {
  if (typeof value !== 'string' || !value) return 'A slug is required.';
  if (value.length > 80) return 'Slugs must be 80 characters or fewer.';
  if (!SLUG_PATTERN.test(value)) return 'Use lowercase letters, numbers and hyphens only.';
  if (/^(en|ru|ar)(-|$)/.test(value)) return 'Slugs cannot start with en, ru or ar.';
  if (value.includes('.')) return 'Slugs cannot contain dots or .html.';
  if (RESERVED_SLUGS.has(value)) return `"${value}" is a reserved path.`;
  return true;
}

/** Category slugs are localized (Cyrillic/Arabic) in the reference markup. */
const CATEGORY_SLUG_PATTERN = /^[\p{L}\p{N}]+(?:-[\p{L}\p{N}]+)*$/u;

export function validateCategorySlug(value: unknown): true | string {
  if (typeof value !== 'string' || !value) return 'A slug is required.';
  if (value.length > 80) return 'Slugs must be 80 characters or fewer.';
  if (!CATEGORY_SLUG_PATTERN.test(value)) {
    return 'Use letters, numbers and hyphens only (no spaces, dots or slashes).';
  }
  return true;
}

type SlugUniquenessContext = {
  document?: {_id?: string; language?: string};
  type?: {name?: string};
  getClient: (options: {apiVersion: string}) => {
    fetch: (query: string, params?: Record<string, unknown>) => Promise<number>;
  };
  defaultIsUnique: (...args: any[]) => boolean | Promise<boolean>;
};

/**
 * D11 document-level i18n: the same slug is expected in en/ru/ar, so the
 * uniqueness check is scoped to the document language. Duplicates inside one
 * language still fail.
 */
export async function uniquePerLanguage(
  slug: string,
  // Sanity passes its own SlugValidationContext; the structural subset below is
  // all this validator needs.
  context: SlugUniquenessContext,
): Promise<boolean> {
  const language = context.document?.language;
  const type = context.type?.name;
  if (!language || !type) return context.defaultIsUnique(slug, context);
  const client = context.getClient({apiVersion: '2024-10-01'});
  const id = context.document?._id ?? '';
  const count = await client.fetch(
    /* groq */ `count(*[_type == $type && language == $language && slug.current == $slug && _id != $id])`,
    {type, language, slug, id},
  );
  return count === 0;
}

export function validateLocalizedValue(value: unknown, required = true): true | string {
  if (!value || typeof value !== 'object') return required ? 'This field is required in all three languages.' : true;
  const record = value as Record<string, unknown>;
  for (const {id} of LANGUAGES) {
    if (required && !String(record[id] ?? '').trim()) {
      return `The ${id} value is required.`;
    }
  }
  return true;
}

export function languageField() {
  return {
    name: 'language',
    title: 'Language / 语言',
    type: 'string' as const,
    options: {list: LANGUAGE_OPTIONS, layout: 'radio' as const},
    readOnly: true,
    validation: (rule: {required: () => unknown}) => rule.required(),
  };
}

export const PAGE_TYPES = [
  'home',
  'company',
  'productIndex',
  'applicationIndex',
  'application',
  'quality',
  'blogIndex',
  'contact',
  'legal',
] as const;

export const PAGE_TYPE_OPTIONS = PAGE_TYPES.map((value) => ({title: value, value}));

export const ALLOWED_SECTIONS: Record<string, string[]> = {
  home: [
    'hero',
    'buyerStrip',
    'featureGrid',
    'productGrid',
    'productRangeIndex',
    'splitImageText',
    'technicalPanel',
    'applicationShowcase',
    'documentBand',
    'statsBar',
    'certBadges',
    'faqAccordion',
    'blogTeaser',
    'testimonial',
    'ctaBanner',
    'logoWall',
  ],
  company: ['pageHeader', 'richText', 'splitImageText', 'statsBar', 'ctaBanner', 'certBadges', 'gallery', 'applicationPoints'],
  productIndex: ['pageHeader', 'productGrid', 'categoryGrid', 'featureGrid', 'ctaBanner'],
  applicationIndex: ['pageHeader', 'categoryGrid', 'featureGrid', 'ctaBanner', 'applicationGrid'],
  application: [
    'applicationHero',
    'applicationIntroVisual',
    'applicationImageSlot',
    'applicationPoints',
    'applicationSelection',
    'briefPanel',
    'numberRow',
    'productGrid',
    'ctaBanner',
  ],
  quality: ['pageHeader', 'richText', 'splitImageText', 'certBadges', 'gallery', 'ctaBanner', 'documentList'],
  blogIndex: ['pageHeader', 'blogLayout', 'blogSidebar', 'blogCategories', 'blogList', 'richText'],
  contact: ['pageHeader', 'contactAside', 'contactGrid', 'enquiryForm', 'socialBlock', 'faqAccordion'],
  legal: ['pageHeader', 'richText', 'ctaBanner'],
};

/** T04 whitelist: spec 2.11.1 — the 10 new blocks plus the 4 retained blocks. */
export const PRODUCT_CATEGORY_SECTIONS = [
  'familyMenu',
  'rangeSidebar',
  'sidebarContact',
  'productSummaryGrid',
  'productSelectionFacts',
  'specGroups',
  'applicationTable',
  'documentTable',
  'ingredientGallery',
  'relatedProducts',
  'productGrid',
  'richText',
  'faqAccordion',
  'ctaBanner',
  'anchorNav',
];

export function validateSectionTypes(sections: unknown, pageType: string): true | string {
  const allowed = ALLOWED_SECTIONS[pageType];
  if (!allowed) return true;
  if (!Array.isArray(sections) || sections.length === 0) return 'Add at least one section.';
  for (const section of sections) {
    const type = (section as {_type?: string})?._type;
    if (type && !allowed.includes(type)) {
      return `Section "${type}" is not allowed for pageType "${pageType}".`;
    }
  }
  return true;
}
