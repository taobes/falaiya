import type {Metadata} from 'next';
import type {ReactNode} from 'react';
import {hasLocale, NextIntlClientProvider} from 'next-intl';
import {getMessages, setRequestLocale} from 'next-intl/server';
import {notFound} from 'next/navigation';
import {routing} from '@/i18n/routing';
import {Header} from '@/components/layout/Header';
import {ClosingBand, Footer} from '@/components/layout/Footer';
import {TopButton} from '@/components/layout/TopButton';
import '@/styles/tailwind.css';
import '@/styles/site.css';
import '@/styles/url-compat.css';

export const metadata: Metadata = {
  icons: {
    icon: '/assets/favicon.png',
  },
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({locale}));
}

type Props = {
  children: ReactNode;
  params: Promise<{locale: string}>;
};

export default async function LocaleLayout({children, params}: Props) {
  const {locale} = await params;
  if (!hasLocale(routing.locales, locale)) notFound();

  setRequestLocale(locale);
  const messages = await getMessages();
  const bodyClass = locale === 'en' ? 'client-preview' : 'client-preview localized-parity';

  return (
    <html lang={locale} dir={locale === 'ar' ? 'rtl' : undefined}>
      <body className={bodyClass}>
        <NextIntlClientProvider locale={locale} messages={messages}>
          <Header locale={locale} />
          {children}
          <ClosingBand locale={locale} />
          <Footer locale={locale} />
          <TopButton />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
