import type {ReactNode} from 'react';
import type {PageContent} from '@/content/pages/types';
import {ClosingBand} from '@/components/layout/Footer';
import {PageJsonLd} from '@/components/seo/PageJsonLd';

type Props = {
  locale: string;
  page: PageContent;
  after?: ReactNode;
};

export function PageTemplate({locale, page, after}: Props) {
  return (
    <>
      <main id="main" dangerouslySetInnerHTML={{__html: page.html}} />
      {after}
      <PageJsonLd blocks={page.jsonLd} />
      {page.closing ? <ClosingBand locale={locale} /> : null}
    </>
  );
}
