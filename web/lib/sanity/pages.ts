import {getPage, hasPage} from '@/content/pages';
import {homeHtml, type HomeLocale} from '@/content/home';
import {isSanityConfigured} from './client';
import {loadSanityBundle} from './documents';
import type {LocaleCode, PageContent} from '@/content/pages/types';
import type {Locale} from './render/types';

/**
 * Reads and renders page data from Sanity when a project is configured.
 * Missing documents, empty datasets and read failures keep the checked-in
 * fallback; the renderer only replaces `<main>` when a document exists.
 */
export async function loadPage(locale: LocaleCode, key: string): Promise<PageContent | null> {
  if (!hasPage(locale, key)) return null;

  const fallback = getPage(locale, key);
  if (!isSanityConfigured) return fallback;

  const result = await loadSanityBundle(locale as Locale, key);
  if (!result) return fallback;

  return {
    ...fallback,
    title: result.doc.title?.trim() || fallback.title,
    description:
      result.doc.seo?.metaDescription?.trim() || result.doc.excerpt?.trim() || fallback.description,
    html: result.html,
  };
}

export async function loadHome(locale: HomeLocale): Promise<string> {
  const fallback = homeHtml[locale];
  if (!isSanityConfigured) return fallback;

  const result = await loadSanityBundle(locale as Locale, 'home');
  return result?.html ?? fallback;
}
