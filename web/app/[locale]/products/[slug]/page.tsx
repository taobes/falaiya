import type {Metadata} from 'next';
import {hasLocale} from 'next-intl';
import {setRequestLocale} from 'next-intl/server';
import {notFound} from 'next/navigation';
import {routing} from '@/i18n/routing';
import {loadPage} from '@/lib/sanity/pages';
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
  const page = await loadPage(locale, key);
  return page ? buildPageMetadata(locale, page) : {};
}

export default async function ProductPage({params}: Props) {
  const {locale, slug} = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const key = `product-${slug}`;
  setRequestLocale(locale);
  const page = await loadPage(locale, key);
  if (!page) notFound();
  return <ProductDetailTemplate locale={locale} page={page} />;
}

export const revalidate = 300;
