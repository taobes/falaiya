import type {Metadata} from 'next';
import {hasLocale} from 'next-intl';
import {setRequestLocale} from 'next-intl/server';
import {notFound} from 'next/navigation';
import {routing} from '@/i18n/routing';
import {loadPage} from '@/lib/sanity/pages';
import {buildPageMetadata} from '@/lib/page-metadata';
import {APPLICATION_SLUGS} from '@/lib/page-manifest';
import {ApplicationDetailTemplate} from '@/components/templates/ApplicationDetailTemplate';

type Props = {params: Promise<{locale: string; slug: string}>};

export const dynamicParams = false;

export function generateStaticParams() {
  return routing.locales.flatMap((locale) =>
    APPLICATION_SLUGS.map((slug) => ({locale, slug})),
  );
}

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {locale, slug} = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const key = `application-${slug}`;
  const page = await loadPage(locale, key);
  return page ? buildPageMetadata(locale, page) : {};
}

export default async function ApplicationPage({params}: Props) {
  const {locale, slug} = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const key = `application-${slug}`;
  setRequestLocale(locale);
  const page = await loadPage(locale, key);
  if (!page) notFound();
  return <ApplicationDetailTemplate locale={locale} page={page} />;
}

export const revalidate = 300;
