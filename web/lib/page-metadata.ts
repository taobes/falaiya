import type {Metadata} from 'next';
import type {LocaleCode, PageContent} from '@/content/pages/types';
import {localeHref} from '@/lib/nav';
import {SITE_URL} from '@/lib/site';

const OG_LOCALE: Record<LocaleCode, string> = {
  en: 'en_US',
  ru: 'ru_RU',
  ar: 'ar_AR',
};

export function buildPageMetadata(locale: LocaleCode, page: PageContent): Metadata {
  const url = localeHref(locale, page.path);

  return {
    metadataBase: new URL(SITE_URL),
    title: page.title,
    description: page.description,
    alternates: {
      canonical: url,
      languages: {
        en: localeHref('en', page.path),
        ru: localeHref('ru', page.path),
        ar: localeHref('ar', page.path),
        'x-default': localeHref('en', page.path),
      },
    },
    openGraph: {
      type: 'website',
      siteName: 'Flaia',
      locale: OG_LOCALE[locale],
      title: page.title,
      description: page.description,
      url,
      images: [{url: '/assets/og-banner.jpg', width: 1200, height: 406}],
    },
    twitter: {
      card: 'summary_large_image',
      title: page.title,
      description: page.description,
      images: ['/assets/og-banner.jpg'],
    },
  };
}
