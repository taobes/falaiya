import type {Metadata} from 'next';
import {hasLocale} from 'next-intl';
import {setRequestLocale} from 'next-intl/server';
import {notFound} from 'next/navigation';
import {routing} from '@/i18n/routing';
import {getPage} from '@/content/pages';
import {buildPageMetadata} from '@/lib/page-metadata';
import {ProductsIndexTemplate} from '@/components/templates/ProductsIndexTemplate';

type Props = {params: Promise<{locale: string}>};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({locale}));
}

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {locale} = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  return buildPageMetadata(locale, getPage(locale, 'products'));
}

export default async function ProductsPage({params}: Props) {
  const {locale} = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  return <ProductsIndexTemplate locale={locale} page={getPage(locale, 'products')} />;
}
