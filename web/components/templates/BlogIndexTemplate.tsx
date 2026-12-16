import type {PageContent} from '@/content/pages/types';
import {BlogFilter} from '@/components/pages/BlogFilter';
import {PageTemplate} from './PageTemplate';

export function BlogIndexTemplate({locale, page}: {locale: string; page: PageContent}) {
  return <PageTemplate locale={locale} page={page} after={<BlogFilter />} />;
}
