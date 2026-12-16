import type {Metadata} from 'next';
import {hasLocale} from 'next-intl';
import {setRequestLocale} from 'next-intl/server';
import {notFound} from 'next/navigation';
import {routing} from '@/i18n/routing';
import {getPage} from '@/content/pages';
import {buildPageMetadata} from '@/lib/page-metadata';
import {QualityTemplate} from '@/components/templates/QualityTemplate';

type Props = {params: Promise<{locale: string}>};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({locale}));
}

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {locale} = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  return buildPageMetadata(locale, getPage(locale, 'quality'));
}

export default async function QualityPage({params}: Props) {
  const {locale} = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  return <QualityTemplate locale={locale} page={getPage(locale, 'quality')} />;
}
