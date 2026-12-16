import type {LocaleCode, PageContent} from './types';
import en from './en.json';
import ru from './ru.json';
import ar from './ar.json';

const PAGES: Record<LocaleCode, Record<string, PageContent>> = {
  en: en as unknown as Record<string, PageContent>,
  ru: ru as unknown as Record<string, PageContent>,
  ar: ar as unknown as Record<string, PageContent>,
};

export function getPage(locale: LocaleCode, key: string): PageContent {
  const page = PAGES[locale]?.[key];
  if (!page) throw new Error(`Missing content for ${locale}/${key}`);
  return page;
}

export function hasPage(locale: LocaleCode, key: string): boolean {
  return Boolean(PAGES[locale]?.[key]);
}
