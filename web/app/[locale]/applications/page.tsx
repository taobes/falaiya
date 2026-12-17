import type {Metadata} from 'next';
import {hasLocale} from 'next-intl';
import {setRequestLocale} from 'next-intl/server';
import {notFound} from 'next/navigation';
import {routing} from '@/i18n/routing';
import {loadPage} from '@/lib/sanity/pages';
import {buildPageMetadata} from '@/lib/page-metadata';
import {ApplicationsIndexTemplate} from '@/components/templates/ApplicationsIndexTemplate';

type Props = {params: Promise<{locale: string}>};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({locale}));
}

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {locale} = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const page = await loadPage(locale, 'applications');
  return page ? buildPageMetadata(locale, page) : {};
}

export default async function ApplicationsPage({params}: Props) {
  const {locale} = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const page = await loadPage(locale, 'applications');
  if (!page) notFound();
  return <ApplicationsIndexTemplate locale={locale} page={page} />;
}

export const revalidate = 300;
