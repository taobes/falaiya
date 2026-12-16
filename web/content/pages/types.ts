export type LocaleCode = 'en' | 'ru' | 'ar';

export type PageTemplate =
  | 'about'
  | 'products'
  | 'product'
  | 'applications'
  | 'application'
  | 'quality'
  | 'blog'
  | 'blogPost'
  | 'contact'
  | 'privacy'
  | 'notFound';

export type PageContent = {
  key: string;
  path: string;
  template: PageTemplate;
  bodyExtra: string;
  closing: boolean;
  title: string;
  description: string;
  html: string;
  jsonLd: Record<string, unknown>[];
};
