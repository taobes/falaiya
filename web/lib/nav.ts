import type {Locale} from '@/i18n/routing';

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

export function navHref(locale: Locale | string, key: NavKey) {
  return key === 'home' ? `/${locale}` : `/${locale}/${key}`;
}

export const FOOTER_PRODUCTS = [
  ['GMS', 'gms'],
  ['PGMS', 'pgms'],
  ['GML', 'gml'],
  ['PGPR', 'pgpr'],
  ['PGE', 'pge'],
  ['SSL', 'ssl'],
] as const;
