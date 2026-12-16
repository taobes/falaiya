export type PageTemplate =
  | 'home'
  | 'about'
  | 'products'
  | 'product'
  | 'applications'
  | 'application'
  | 'quality'
  | 'blog'
  | 'blogPost'
  | 'contact'
  | 'privacy';

export type PageManifestEntry = {
  key: string;
  path: string;
  template: PageTemplate;
};

export const PAGE_MANIFEST: PageManifestEntry[] = [
  {key: 'home', path: '/', template: 'home'},
  {key: 'about', path: '/about', template: 'about'},
  {key: 'products', path: '/products', template: 'products'},
  {key: 'product-citrem', path: '/products/citrem', template: 'product'},
  {key: 'product-csl', path: '/products/csl', template: 'product'},
  {key: 'product-datem', path: '/products/datem', template: 'product'},
  {key: 'product-gml', path: '/products/gml', template: 'product'},
  {key: 'product-gms', path: '/products/gms', template: 'product'},
  {key: 'product-lecithin', path: '/products/lecithin', template: 'product'},
  {key: 'product-pge', path: '/products/pge', template: 'product'},
  {key: 'product-pgms', path: '/products/pgms', template: 'product'},
  {key: 'product-pgpr', path: '/products/pgpr', template: 'product'},
  {key: 'product-ssl', path: '/products/ssl', template: 'product'},
  {key: 'product-sugar-esters', path: '/products/sugar-esters', template: 'product'},
  {key: 'applications', path: '/applications', template: 'applications'},
  {key: 'application-bakery', path: '/applications/bakery', template: 'application'},
  {key: 'application-beverages', path: '/applications/beverages', template: 'application'},
  {key: 'application-chocolate', path: '/applications/chocolate', template: 'application'},
  {key: 'application-dairy', path: '/applications/dairy', template: 'application'},
  {key: 'application-fats', path: '/applications/fats', template: 'application'},
  {key: 'application-noodles', path: '/applications/noodles', template: 'application'},
  {key: 'quality', path: '/quality', template: 'quality'},
  {key: 'blog', path: '/blog', template: 'blog'},
  {key: 'blog-bakery-emulsifier-evaluation', path: '/blog/bakery-emulsifier-evaluation', template: 'blogPost'},
  {key: 'blog-choosing-food-emulsifiers', path: '/blog/choosing-food-emulsifiers', template: 'blogPost'},
  {key: 'blog-preparing-an-emulsifier-quotation', path: '/blog/preparing-an-emulsifier-quotation', template: 'blogPost'},
  {key: 'contact', path: '/contact', template: 'contact'},
  {key: 'privacy', path: '/privacy', template: 'privacy'},
];

export const PAGE_BY_KEY = new Map(PAGE_MANIFEST.map((page) => [page.key, page]));

export const PRODUCT_SLUGS = PAGE_MANIFEST.filter((page) => page.template === 'product').map(
  (page) => page.path.split('/').pop() as string,
);
export const APPLICATION_SLUGS = PAGE_MANIFEST.filter((page) => page.template === 'application').map(
  (page) => page.path.split('/').pop() as string,
);
export const BLOG_SLUGS = PAGE_MANIFEST.filter((page) => page.template === 'blogPost').map(
  (page) => page.path.split('/').pop() as string,
);
