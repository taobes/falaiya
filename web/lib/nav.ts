import {routing, type Locale} from '@/i18n/routing';

export const NAV_KEYS = [
  'home',
  'about',
  'products',
  'applications',
  'quality',
  'blog',
  'contact',
] as const;

export type NavKey = (typeof NAV_KEYS)[number];

/** English is served at the root; other locales keep a path prefix. */
export function localeHref(locale: Locale | string, path = '') {
  const suffix = !path || path === '/' ? '' : path.startsWith('/') ? path : `/${path}`;
  if (locale === routing.defaultLocale) return suffix || '/';
  return `/${locale}${suffix}`;
}

export function navHref(locale: Locale | string, key: NavKey) {
  return localeHref(locale, key === 'home' ? '' : key);
}

/** Swap the locale prefix of the current path, keeping the rest of the route. */
export function switchLocaleHref(pathname: string, target: Locale) {
  const match = pathname.match(/^\/(en|ru|ar)(?=\/|$)/);
  const rest = (match ? pathname.slice(match[0].length) : pathname).replace(/\/+$/, '');
  return localeHref(target, rest);
}

export const FOOTER_PRODUCTS = [
  ['GMS', 'gms'],
  ['PGMS', 'pgms'],
  ['GML', 'gml'],
  ['PGPR', 'pgpr'],
  ['PGE', 'pge'],
  ['SSL', 'ssl'],
] as const;
