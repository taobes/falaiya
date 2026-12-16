import type {MetadataRoute} from 'next';
import {routing} from '@/i18n/routing';
import {localeHref} from '@/lib/nav';

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.flaiafood.com';
  const absolute = (path: string) => new URL(path, siteUrl).toString();

  return routing.locales.map((locale) => ({
    url: absolute(localeHref(locale)),
    changeFrequency: 'monthly',
    priority: locale === routing.defaultLocale ? 1 : 0.8,
    alternates: {
      languages: {
        en: absolute('/'),
        ru: absolute('/ru'),
        ar: absolute('/ar'),
        'x-default': absolute('/'),
      },
    },
  }));
}
