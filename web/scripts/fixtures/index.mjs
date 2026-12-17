/**
 * Fixture bundle builder: turns the checked-in page snapshots into
 * Sanity-shaped documents (`{doc, refs}`) that the renderer consumes.
 *
 * Per-template extractors live in ./templates/<template>.mjs and must only use
 * fields that exist in sanity/schemas. No HTML passthrough fields.
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(__dirname, '../..');
export const fixtureRoot = path.join(webRoot, 'tests', 'fixtures', 'sanity');

export const locales = ['en', 'ru', 'ar'];

const TEMPLATE_FOR_PAGE = {
  home: {module: 'home', docType: 'page', pageType: 'home'},
  about: {module: 'page', docType: 'page', pageType: 'company'},
  quality: {module: 'page', docType: 'page', pageType: 'quality'},
  privacy: {module: 'page', docType: 'page', pageType: 'legal'},
  applications: {module: 'page', docType: 'page', pageType: 'applicationIndex'},
  products: {module: 'page', docType: 'page', pageType: 'productIndex'},
  product: {module: 'productCategory', docType: 'productCategory'},
  application: {module: 'application', docType: 'page', pageType: 'application'},
  blog: {module: 'blogIndex', docType: 'page', pageType: 'blogIndex'},
  blogPost: {module: 'blogPost', docType: 'blogPost'},
  contact: {module: 'contact', docType: 'page', pageType: 'contact'},
};

export function loadPages(locale) {
  return JSON.parse(fs.readFileSync(path.join(webRoot, 'content', 'pages', `${locale}.json`), 'utf8'));
}

export function homeHtml(locale) {
  return fs.readFileSync(path.join(webRoot, 'content', 'home', `${locale}.html`), 'utf8');
}

export function pageList(locale) {
  const pages = loadPages(locale);
  const list = [{key: 'home', path: '/', template: 'home', title: '', description: '', html: homeHtml(locale)}];
  for (const page of Object.values(pages)) list.push(page);
  return list;
}

/** Build the `{doc, refs}` bundle for one page and locale. */
export async function buildBundle(key, locale) {
  const pages = loadPages(locale);
  const page =
    key === 'home'
      ? {key: 'home', path: '/', template: 'home', title: '', description: '', html: homeHtml(locale)}
      : pages[key];
  if (!page) throw new Error(`Unknown page: ${key}`);

  const target = TEMPLATE_FOR_PAGE[page.template];
  if (!target) throw new Error(`No fixture mapping for template "${page.template}" (${key})`);

  const extractor = await import(`./templates/${target.module}.mjs`);
  const bundle = await extractor.extract({
    key,
    locale,
    page,
    html: page.html,
    pages,
    docType: target.docType,
    pageType: target.pageType,
  });

  bundle.doc = bundle.doc ?? {};
  bundle.doc._type = bundle.doc._type ?? target.docType;
  bundle.doc._id = bundle.doc._id ?? `${target.docType}.${locale}.${key}`;
  bundle.doc.language = locale;
  if (target.docType === 'page') {
    bundle.doc.pageType = bundle.doc.pageType ?? target.pageType;
    bundle.doc.translationKey = bundle.doc.translationKey ?? key;
    bundle.doc.title = bundle.doc.title ?? page.title;
    bundle.doc.slug = bundle.doc.slug ?? {_type: 'slug', current: page.path.split('/').filter(Boolean).pop() ?? ''};
  }
  bundle.refs = bundle.refs ?? {};
  return bundle;
}

export async function writeFixtures() {
  for (const locale of locales) {
    const dir = path.join(fixtureRoot, locale);
    fs.mkdirSync(dir, {recursive: true});
    for (const page of pageList(locale)) {
      const bundle = await buildBundle(page.key, locale);
      fs.writeFileSync(path.join(dir, `${page.key}.json`), `${JSON.stringify(bundle, null, 2)}\n`);
    }
  }
}
