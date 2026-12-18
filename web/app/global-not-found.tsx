import {headers} from 'next/headers';
import {NextIntlClientProvider} from 'next-intl';
import {Header} from '@/components/layout/Header';
import {Footer} from '@/components/layout/Footer';
import {TopButton} from '@/components/layout/TopButton';
import {notFoundHtml, type NotFoundLocale} from '@/content/not-found';
import en from '@/messages/en.json';
import ru from '@/messages/ru.json';
import ar from '@/messages/ar.json';
import '@/styles/tailwind.css';
import '@/styles/site.css';
import '@/styles/url-compat.css';
import '@/styles/language-switcher.css';

const TITLES: Record<NotFoundLocale, string> = {
  en: 'Page not found — Flaia',
  ru: 'Страница не найдена — Flaia',
  ar: 'الصفحة غير موجودة — Flaia',
};

const MESSAGES = {en, ru, ar};

function localeFromPath(pathname: string): NotFoundLocale {
  if (pathname === '/ru' || pathname.startsWith('/ru/')) return 'ru';
  if (pathname === '/ar' || pathname.startsWith('/ar/')) return 'ar';
  return 'en';
}

export default async function GlobalNotFound() {
  const pathname = (await headers()).get('x-pathname') ?? '/';
  const locale = localeFromPath(pathname);

  return (
    <html lang={locale} dir={locale === 'ar' ? 'rtl' : undefined}>
      <head>
        <title>{TITLES[locale]}</title>
        <meta name="robots" content="noindex,nofollow" />
        <link rel="icon" type="image/png" sizes="32x32" href="/assets/favicon-32.png" />
      </head>
      <body className={locale === 'en' ? 'client-preview' : 'client-preview localized-parity'}>
        <NextIntlClientProvider locale={locale} messages={MESSAGES[locale]}>
          <Header locale={locale} />
          <main id="main" dangerouslySetInnerHTML={{__html: notFoundHtml[locale]}} />
          <Footer locale={locale} />
          <TopButton />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
