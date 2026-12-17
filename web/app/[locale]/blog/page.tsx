import type {Metadata} from 'next';
import {hasLocale} from 'next-intl';
import {setRequestLocale} from 'next-intl/server';
import {notFound} from 'next/navigation';
import {routing} from '@/i18n/routing';
import {loadPage} from '@/lib/sanity/pages';
import {buildPageMetadata} from '@/lib/page-metadata';
import {BlogIndexTemplate} from '@/components/templates/BlogIndexTemplate';

type Props = {params: Promise<{locale: string}>};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({locale}));
}

export async function generateMetadata({params}: Props): Promise<Metadata> {
  const {locale} = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const page = await loadPage(locale, 'blog');
  return page ? buildPageMetadata(locale, page) : {};
}

export default async function BlogPage({params}: Props) {
  const {locale} = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const page = await loadPage(locale, 'blog');
  if (!page) notFound();
  return <BlogIndexTemplate locale={locale} page={page} />;
}

export const revalidate = 300;
