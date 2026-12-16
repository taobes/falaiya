import type {PageContent} from '@/content/pages/types';
import {ProductFamilyMenu} from '@/components/pages/ProductFamilyMenu';
import {PageTemplate} from './PageTemplate';

export function ProductDetailTemplate({locale, page}: {locale: string; page: PageContent}) {
  return <PageTemplate locale={locale} page={page} after={<ProductFamilyMenu />} />;
}
