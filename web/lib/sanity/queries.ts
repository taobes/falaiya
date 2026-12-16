/* GROQ queries used by the incremental Sanity data layer. */

export const PAGE_FIELDS = /* groq */ `
  title,
  seo {metaTitle, metaDescription, noIndex, canonicalOverride}
`;

export const PAGE_BY_KEY_QUERY = /* groq */ `
  *[_type == "page" && language == $language && translationKey == $key][0]{
    ${PAGE_FIELDS}
  }
`;

export const PRODUCT_CATEGORY_BY_KEY_QUERY = /* groq */ `
  *[_type == "productCategory" && language == $language && categoryKey == $key][0]{
    ${PAGE_FIELDS}
  }
`;

export const BLOG_POST_BY_KEY_QUERY = /* groq */ `
  *[_type == "blogPost" && language == $language && postKey == $key][0]{
    ${PAGE_FIELDS}
  }
`;

export const SITE_SETTINGS_QUERY = /* groq */ `
  *[_type == "siteSettings"][0]{
    brandName,
    legalName,
    logo,
    email,
    phone,
    address,
    defaultSeo
  }
`;

export const PAGE_SLUGS_QUERY = /* groq */ `
  *[_type == "page" && defined(slug.current)]{language, "slug": slug.current, pageType}
`;

export const PRODUCT_CATEGORY_SLUGS_QUERY = /* groq */ `
  *[_type == "productCategory" && defined(slug.current)]{language, categoryKey, "slug": slug.current}
`;

export const BLOG_POST_SLUGS_QUERY = /* groq */ `
  *[_type == "blogPost" && defined(slug.current) && defined(publishedAt)]{language, postKey, "slug": slug.current}
`;
