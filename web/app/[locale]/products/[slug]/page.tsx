import type {Metadata} from 'next';
import {hasLocale} from 'next-intl';
import {setRequestLocale} from 'next-intl/server';
import {notFound} from 'next/navigation';
import {routing} from '@/i18n/routing';
import {getPage, hasPage} from '@/content/pages';
import {buildPageMetadata} from '@/lib/page-metadata';
import {PRODUCT_SLUGS} from '@/lib/page-manifest';
import {ProductDetailTemplate} from '@/components/templates/ProductDetailTemplate';

type Props = {params: Promise<{locale: string; slug: string}>};

export const dynamicParams = false;

export function generateStaticParams() {
  return routing.locales.flatMap((locale) =>
    PRODUCT_SLUGS.map((slug) => ({locale, slug})),
  );
}

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {locale, slug} = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const key = `product-${slug}`;
  if (!hasPage(locale, key)) return {};
  return buildPageMetadata(locale, getPage(locale, key));
}

export default async function ProductPage({params}: Props) {
  const {locale, slug} = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const key = `product-${slug}`;
  if (!hasPage(locale, key)) notFound();
  setRequestLocale(locale);
  return <ProductDetailTemplate locale={locale} page={getPage(locale, key)} />;
}
