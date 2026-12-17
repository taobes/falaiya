import {isSanityConfigured} from './client';
import {sanityFetch} from './fetch';
import {renderDocument} from './render';
import type {Dict, Locale} from './render/types';

/**
 * One request returns the requested document plus the reference projections the
 * renderer needs. `select` keeps page/productCategory/blogPost documents behind
 * a single round trip.
 */
const PRODUCT_PROJECTION = /* groq */ `
  _id,
  title,
  slug,
  applications,
  "familyId": family->_id,
  "href": select($language == "en" => "/products/" + slug.current, "/" + $language + "/products/" + slug.current),
  "url": select($language == "en" => "/products/" + slug.current, "/" + $language + "/products/" + slug.current),
  "identityTag": family->identityTag.value,
  "image": family->media[0],
  "applicationKeys": family->applicationUses[].industryKey,
  "fullLabel": catalog.fullLabel,
  "form": catalog.form,
  "formLabel": catalog.formLabel,
  "applicationsLabel": catalog.applicationsLabel,
  "focus": catalog.focus,
  "imageCaption": catalog.imageCaption,
  "metaLabel": catalog.metaLabel,
  "searchText": catalog.searchText,
  "viewAriaLabel": catalog.viewAriaLabel,
  "contactHref": catalog.contactHref,
  "applicationText": array::join(applications, " · "),
  "catalog": catalog
`;

const POST_PROJECTION = /* groq */ `
  _id,
  title,
  slug,
  excerpt,
  categoryKey,
  publishedAt,
  "categoryLabel": *[_type == "blogCategory" && language == $language && categoryKey == ^.categoryKey][0].title,
  "href": select($language == "en" => "/blog/" + slug.current, "/" + $language + "/blog/" + slug.current)
`;

export const DOCUMENT_BUNDLE_QUERY = /* groq */ `
  {
    "doc": select(
      $type == "page" => *[_type == "page" && language == $language && translationKey == $key][0],
      $type == "productCategory" => *[_type == "productCategory" && language == $language && categoryKey == $key][0],
      *[_type == "blogPost" && language == $language && postKey == $key][0]
    ),
    "products": *[_type == "product" && language == $language] | order(title asc) {
      ${PRODUCT_PROJECTION}
    },
    "posts": *[_type == "blogPost" && language == $language && defined(slug.current)] | order(publishedAt desc) {
      ${POST_PROJECTION}
    },
    "categories": *[_type == "blogCategory" && language == $language] {
      categoryKey,
      title
    },
    "site": *[_type == "siteSettings"][0]
  }
`;

export type SanityBundleResult = {
  html: string;
  doc: Dict;
  refs: Dict;
};

function sourceFor(key: string) {
  if (key.startsWith('product-')) {
    return {type: 'productCategory', value: key.slice('product-'.length)};
  }
  if (key.startsWith('blog-')) {
    return {type: 'blogPost', value: key.slice('blog-'.length)};
  }
  return {type: 'page', value: key};
}

function refId(value: unknown): string | undefined {
  if (typeof value === 'string') return value;
  if (value && typeof value === 'object') {
    const record = value as Dict;
    return record._ref ?? record._id;
  }
  return undefined;
}

function formatDate(value: unknown, locale: Locale): string | undefined {
  if (!value) return undefined;
  const date = new Date(String(value));
  if (Number.isNaN(date.getTime())) return undefined;
  return new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : locale, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

/** Replace document references with the resolved projections the renderer expects. */
function hydrate(doc: Dict, products: Dict[], posts: Dict[], categories: Dict[], locale: Locale): Dict {
  const productById = new Map(products.map((product) => [product._id, product]));
  const productByFamily = new Map(products.map((product) => [product.familyId, product]));
  const postById = new Map(posts.map((post) => [post._id, post]));
  const categoryByKey = new Map(categories.map((category) => [category.categoryKey, category]));

  const sections: Dict[] = Array.isArray(doc.sections) ? doc.sections : [];
  for (const section of sections) {
    if (section._type === 'productGrid' || section._type === 'relatedProducts') {
      if (Array.isArray(section.products)) {
        section.products = section.products
          .map((reference: unknown) => productById.get(refId(reference) ?? ''))
          .filter(Boolean);
      }
    }
    if (section._type === 'blogTeaser' && Array.isArray(section.posts)) {
      section.posts = section.posts
        .map((reference: unknown) => postById.get(refId(reference) ?? ''))
        .filter(Boolean);
    }
  }

  if (doc._type === 'blogPost') {
    doc.categoryLabel =
      doc.categoryLabel ?? categoryByKey.get(doc.categoryKey)?.title ?? doc.categoryKey ?? '';
    doc.dateLabel = doc.dateLabel ?? formatDate(doc.publishedAt, locale);
    if (doc.articleSidebar) {
      if (Array.isArray(doc.articleSidebar.relatedProducts)) {
        doc.articleSidebar.relatedProducts = doc.articleSidebar.relatedProducts
          .map((reference: unknown) => productByFamily.get(refId(reference) ?? ''))
          .filter(Boolean);
      }
      if (Array.isArray(doc.articleSidebar.moreArticles)) {
        doc.articleSidebar.moreArticles = doc.articleSidebar.moreArticles
          .map((reference: unknown) => refId(reference))
          .filter(Boolean);
      }
    }
  }

  return doc;
}

/**
 * Read and render one page from Sanity. Returns null when the project is not
 * configured, the document is missing, or the read fails — callers then keep
 * the checked-in fallback.
 */
export async function loadSanityBundle(locale: Locale, key: string): Promise<SanityBundleResult | null> {
  if (!isSanityConfigured) return null;
  const source = sourceFor(key);

  try {
    const result = await sanityFetch<{doc: Dict | null; products: Dict[]; posts: Dict[]; categories: Dict[]; site: Dict | null}>({
      query: DOCUMENT_BUNDLE_QUERY,
      params: {type: source.type, key: source.value, language: locale},
      tags: [`${source.type}:${locale}:${source.value}`, `${source.type}:${locale}`],
    });
    if (!result?.doc) return null;

    const products = result.products ?? [];
    const posts = result.posts ?? [];
    const categories = result.categories ?? [];
    const doc = hydrate(result.doc, products, posts, categories, locale);
    const refs = {products, posts, categories, site: result.site ?? undefined};
    const html = renderDocument({doc, refs}, {locale, path: '/'});
    if (!html.trim()) return null;

    return {html, doc, refs};
  } catch (error) {
    const status = (error as {statusCode?: number; status?: number})?.statusCode ??
      (error as {status?: number})?.status;
    if (status === 401 || status === 403) {
      console.warn(`Sanity read returned ${status}; a read token is required.`);
    } else {
      console.warn(
        `Sanity bundle ${source.type}:${locale}:${source.value} failed; using fallback.`,
        error instanceof Error ? `${error.name}: ${error.message}` : error,
      );
    }
    return null;
  }
}
