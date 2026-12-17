import type {Dict, Locale} from './render/types';

/**
 * Query projections and reference hydration shared by the Sanity loader and the
 * import-package verification. This module is pure (no next-sanity imports) so
 * `scripts/visual/compare-fixtures.mjs --from-ndjson` can exercise the same code
 * path as production.
 */

export const PRODUCT_PROJECTION = /* groq */ `
  _id,
  title,
  slug,
  applications,
  "familyId": family->_id,
  "href": select($language == "en" => "/products/" + slug.current, "/" + $language + "/products/" + slug.current),
  "url": select($language == "en" => "/products/" + slug.current, "/" + $language + "/products/" + slug.current),
  "identityTag": coalesce(identityTag, family->identityTag.value),
  "image": family->media[0],
  "applicationKeys": coalesce(applicationKeys, family->applicationUses[].industryKey),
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

export const POST_PROJECTION = /* groq */ `
  _id,
  title,
  slug,
  excerpt,
  categoryKey,
  publishedAt,
  dateLabel,
  "categoryLabel": *[_type == "blogCategory" && language == $language && categoryKey == ^.categoryKey][0].title,
  "href": select($language == "en" => "/blog/" + slug.current, "/" + $language + "/blog/" + slug.current)
`;

export function refId(value: unknown): string | undefined {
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

/**
 * Resolve one product card item.
 *
 * Items imported from the reference pages are `productCard` objects that keep
 * the page's verbatim display copy next to a product/family reference (D05).
 * The referenced document only fills the fields the page did not override, so
 * captions, alts and card titles stay exactly as the reference rendered them.
 */
function resolveProductCard(item: unknown, productById: Map<string, Dict>, productByFamily: Map<string, Dict>): Dict | undefined {
  if (!item || typeof item !== 'object') return undefined;
  const record = item as Dict;
  if (record._type !== 'productCard') {
    return productById.get(refId(record) ?? '');
  }
  const base =
    productById.get(refId(record.product) ?? '') ?? productByFamily.get(refId(record.family) ?? '') ?? {};
  const {product, family, _key, _type, ...display} = record;
  const merged: Dict = {...base};
  for (const [key, value] of Object.entries(display)) {
    if (value === undefined || value === null || value === '') continue;
    merged[key] = value;
  }
  return merged;
}

/** Replace document references with the resolved projections the renderer expects. */
export function hydrate(doc: Dict, products: Dict[], posts: Dict[], categories: Dict[], locale: Locale): Dict {
  const productById = new Map(products.map((product) => [product._id, product]));
  const productByFamily = new Map(products.map((product) => [product.familyId, product]));
  const postById = new Map(posts.map((post) => [post._id, post]));
  const categoryByKey = new Map(categories.map((category) => [category.categoryKey, category]));

  const sections: Dict[] = Array.isArray(doc.sections) ? doc.sections : [];
  for (const section of sections) {
    if (section._type === 'productGrid' || section._type === 'relatedProducts') {
      if (Array.isArray(section.products)) {
        section.products = section.products
          .map((item: unknown) => resolveProductCard(item, productById, productByFamily))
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
          .map((item: unknown) => resolveProductCard(item, productById, productByFamily))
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
