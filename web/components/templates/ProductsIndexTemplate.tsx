import type {PageContent} from '@/content/pages/types';
import {ProductCatalog} from '@/components/pages/ProductCatalog';
import {PageTemplate} from './PageTemplate';

export function ProductsIndexTemplate({locale, page}: {locale: string; page: PageContent}) {
  return <PageTemplate locale={locale} page={page} after={<ProductCatalog />} />;
}
