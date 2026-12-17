import {isSanityConfigured} from './client';
import {sanityFetch} from './fetch';
import {hydrate, POST_PROJECTION, PRODUCT_PROJECTION} from './bundle';
import {renderDocument} from './render';
import type {Dict, Locale} from './render/types';

/**
 * One request returns the requested document plus the reference projections the
 * renderer needs. `select` keeps page/productCategory/blogPost documents behind
 * a single round trip.
 */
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
