import type {PageContent} from '@/content/pages/types';
import {PageTemplate} from './PageTemplate';

export function PrivacyTemplate({locale, page}: {locale: string; page: PageContent}) {
  return <PageTemplate locale={locale} page={page} />;
}
