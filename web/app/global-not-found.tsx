import {NextIntlClientProvider} from 'next-intl';
import {Header} from '@/components/layout/Header';
import {Footer} from '@/components/layout/Footer';
import {TopButton} from '@/components/layout/TopButton';
import {notFoundHtml} from '@/content/not-found';
import messages from '@/messages/en.json';
import '@/styles/tailwind.css';
import '@/styles/site.css';
import '@/styles/url-compat.css';

export default function GlobalNotFound() {
  return (
    <html lang="en">
      <head>
        <title>Page not found — Flaia</title>
        <meta name="robots" content="noindex,nofollow" />
        <link rel="icon" href="/assets/favicon.png" />
      </head>
      <body className="client-preview">
        <NextIntlClientProvider locale="en" messages={messages}>
          <Header locale="en" />
          <main id="main" dangerouslySetInnerHTML={{__html: notFoundHtml}} />
          <Footer locale="en" />
          <TopButton />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
