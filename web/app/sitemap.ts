import type {MetadataRoute} from 'next';
import {routing} from '@/i18n/routing';
import {localeHref} from '@/lib/nav';
import {PAGE_MANIFEST} from '@/lib/page-manifest';
import {SITE_URL} from '@/lib/site';

export default function sitemap(): MetadataRoute.Sitemap {
  const absolute = (path: string) => new URL(path, SITE_URL).toString();
  const languages = (path: string) => ({
    en: absolute(localeHref('en', path)),
    ru: absolute(localeHref('ru', path)),
    ar: absolute(localeHref('ar', path)),
    'x-default': absolute(localeHref('en', path)),
  });

  return PAGE_MANIFEST.flatMap((page) =>
    routing.locales.map((locale) => ({
      url: absolute(localeHref(locale, page.path)),
      changeFrequency: 'monthly' as const,
      priority: page.template === 'home' ? 1 : page.template === 'products' || page.template === 'applications' ? 0.9 : 0.7,
      alternates: {languages: languages(page.path)},
    })),
  );
}
