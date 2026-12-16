import {draftMode} from 'next/headers';
import {getPage, hasPage} from '@/content/pages';
import {homeHtml, type HomeLocale} from '@/content/home';
import {isSanityConfigured} from './client';
import {sanityFetch} from './fetch';
import {
  BLOG_POST_BY_KEY_QUERY,
  PAGE_BY_KEY_QUERY,
  PRODUCT_CATEGORY_BY_KEY_QUERY,
} from './queries';
import type {LocaleCode, PageContent} from '@/content/pages/types';

type SanityPageDocument = {
  title?: string;
  seo?: {metaDescription?: string};
};

function documentQuery(key: string) {
  if (key.startsWith('product-')) {
    return {
      query: PRODUCT_CATEGORY_BY_KEY_QUERY,
      field: 'categoryKey',
      value: key.slice('product-'.length),
      type: 'productCategory',
    };
  }
  if (key.startsWith('blog-')) {
    return {
      query: BLOG_POST_BY_KEY_QUERY,
      field: 'postKey',
      value: key.slice('blog-'.length),
      type: 'blogPost',
    };
  }
  return {query: PAGE_BY_KEY_QUERY, field: 'translationKey', value: key, type: 'page'};
}

async function isDraftPreview() {
  if (!isSanityConfigured) return false;
  try {
    return (await draftMode()).isEnabled;
  } catch {
    return false;
  }
}

/**
 * Reads page data from Sanity when a project is configured, otherwise from the
 * checked-in JSON snapshot. Bodies still come from the snapshot until the
 * section renderer is wired to the schema blocks.
 */
export async function loadPage(locale: LocaleCode, key: string): Promise<PageContent | null> {
  if (!hasPage(locale, key)) return null;

  const fallback = getPage(locale, key);
  if (!isSanityConfigured) return fallback;

  const source = documentQuery(key);
  const draft = await isDraftPreview();

  try {
    const document = await sanityFetch<SanityPageDocument | null>({
      query: source.query,
      params: {language: locale, key: source.value},
      tags: [`${source.type}:${locale}:${source.value}`, `${source.type}:${locale}`],
      draft,
    });
    if (!document) return fallback;

    return {
      ...fallback,
      title: document.title?.trim() || fallback.title,
      description: document.seo?.metaDescription?.trim() || fallback.description,
    };
  } catch {
    return fallback;
  }
}

export async function loadHome(locale: HomeLocale) {
  return homeHtml[locale];
}
