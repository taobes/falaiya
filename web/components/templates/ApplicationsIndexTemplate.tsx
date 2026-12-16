import type {PageContent} from '@/content/pages/types';
import {ApplicationImageSlots} from '@/components/pages/ApplicationImageSlots';
import {PageTemplate} from './PageTemplate';

export function ApplicationsIndexTemplate({locale, page}: {locale: string; page: PageContent}) {
  return <PageTemplate locale={locale} page={page} after={<ApplicationImageSlots />} />;
}
