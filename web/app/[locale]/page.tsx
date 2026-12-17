import type {Metadata} from 'next';
import {getTranslations, setRequestLocale} from 'next-intl/server';
import {routing} from '@/i18n/routing';
import {loadHome} from '@/lib/sanity/pages';
import type {HomeLocale} from '@/content/home';
import {HomeCarousel} from '@/components/home/HomeCarousel';
import {ClosingBand} from '@/components/layout/Footer';
import {localeHref} from '@/lib/nav';

export function generateStaticParams() {
  return routing.locales.map((locale) => ({locale}));
}

type Props = {
  params: Promise<{locale: string}>;
};

const OG_LOCALE: Record<string, string> = {
  en: 'en_US',
  ru: 'ru_RU',
  ar: 'ar_AR',
};

const STRUCTURED_DATA = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': 'https://www.flaiafood.com/#organization',
      name: 'Hainan Flaia Industry Co., Ltd.',
      alternateName: 'Flaia',
      url: 'https://www.flaiafood.com/',
      email: 'sales@flaiafood.com',
    },
    {
      '@type': 'WebSite',
      '@id': 'https://www.flaiafood.com/#website',
      name: 'Flaia Food Ingredients',
      url: 'https://www.flaiafood.com/',
      publisher: {'@id': 'https://www.flaiafood.com/#organization'},
    },
  ],
};

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {locale} = await params;
  const t = await getTranslations({locale});
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.flaiafood.com';

  return {
    metadataBase: new URL(siteUrl),
    title: {absolute: t('meta.title')},
    description: t('meta.description'),
    alternates: {
      canonical: localeHref(locale),
      languages: {
        en: '/',
        ru: '/ru',
        ar: '/ar',
        'x-default': '/',
      },
    },
    openGraph: {
      type: 'website',
      siteName: 'Flaia',
      locale: OG_LOCALE[locale],
      title: t('meta.title'),
      description: t('meta.description'),
      url: localeHref(locale),
      images: [{url: '/assets/og-banner.jpg', width: 1200, height: 406}],
    },
    twitter: {
      card: 'summary_large_image',
      title: t('meta.title'),
      description: t('meta.description'),
      images: ['/assets/og-banner.jpg'],
    },
  };
}

export default async function HomePage({params}: Props) {
  const {locale} = await params;
  setRequestLocale(locale);
  const html = await loadHome(locale as HomeLocale);

  return (
    <>
      <main id="main" dangerouslySetInnerHTML={{__html: html}} />
      <HomeCarousel locale={locale} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{__html: JSON.stringify(STRUCTURED_DATA)}}
      />
      <ClosingBand locale={locale} />
    </>
  );
}

export const revalidate = 300;
