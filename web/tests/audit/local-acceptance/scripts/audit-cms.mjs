/**
 * Local acceptance: CMS coverage and field completeness (read-only).
 */
import fs from 'node:fs';
import path from 'node:path';

const webRoot = '/workspace/falaiya-tx3umhdh/web';
const outDir = path.join(webRoot, 'tests/audit/local-acceptance');
fs.mkdirSync(outDir, {recursive: true});

const projectId = 'r6l7lo43';
const dataset = 'production';
const api = `https://${projectId}.api.sanity.io/v2023-01-01/data/query/${dataset}`;
const base = 'http://127.0.0.1:3100';
const locales = ['en', 'ru', 'ar'];

const pages = Object.values(JSON.parse(fs.readFileSync(path.join(webRoot, 'content/pages/en.json'), 'utf8')));
const keys = ['home', ...pages.map((page) => page.key)];

async function query(groq) {
  const url = `${api}?query=${encodeURIComponent(groq)}`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Sanity ${response.status}: ${await response.text()}`);
  const json = await response.json();
  return json.result;
}

const pageDocs = await query(
  '*[_type == "page"]{language, translationKey, title, pageType, "slug": slug.current, "metaDescription": seo.metaDescription, "blocks": count(sections)}',
);
const productDocs = await query(
  '*[_type == "productCategory"]{language, categoryKey, title, "slug": slug.current, "metaDescription": seo.metaDescription, "sections": count(sections), "familyKeys": count(familyKeys)}',
);
const blogDocs = await query(
  '*[_type == "blogPost"]{language, postKey, title, "slug": slug.current, excerpt, publishedAt, categoryKey, "metaDescription": seo.metaDescription, "blocks": count(body)}',
);
const productFamilies = await query('*[_type == "productFamily"]{_id, identityTag, "media": count(media), "applicationUses": count(applicationUses)}');
const siteSettings = await query('*[_type == "siteSettings"]{brandName, legalName, email, phone, address}');

const failures = [];
const coverage = [];
for (const locale of locales) {
  for (const key of keys) {
    let found = null;
    if (key === 'home' || !key.startsWith('product-') && !key.startsWith('blog-')) {
      found = pageDocs.find((doc) => doc.language === locale && (doc.translationKey === key || (key === 'home' && doc.pageType === 'home')));
    } else if (key.startsWith('product-')) {
      const categoryKey = key.slice('product-'.length);
      found = productDocs.find((doc) => doc.language === locale && doc.categoryKey === categoryKey);
    } else {
      const postKey = key.slice('blog-'.length);
      found = blogDocs.find((doc) => doc.language === locale && doc.postKey === postKey);
    }
    coverage.push({locale, key, found: Boolean(found), title: found?.title ?? null});
    if (!found) failures.push({item: `${locale}:${key}`, message: 'no CMS document'});
  }
}

const samples = [
  {label: 'product gms (en)', doc: productDocs.find((item) => item.language === 'en' && item.categoryKey === 'gms'), url: '/products/gms', required: ['title', 'slug', 'metaDescription'], counts: ['sections', 'familyKeys']},
  {label: 'application bakery (en)', doc: pageDocs.find((item) => item.language === 'en' && item.translationKey === 'application-bakery'), url: '/applications/bakery', required: ['title', 'slug', 'metaDescription'], counts: ['blocks']},
  {label: 'blog choosing-food-emulsifiers (en)', doc: blogDocs.find((item) => item.language === 'en' && item.postKey === 'choosing-food-emulsifiers'), url: '/blog/choosing-food-emulsifiers', required: ['title', 'slug', 'excerpt', 'publishedAt', 'categoryKey', 'metaDescription'], counts: ['blocks']},
];

const sampleReport = [];
for (const sample of samples) {
  const doc = sample.doc;
  const missing = [];
  if (!doc) missing.push('document');
  else {
    for (const field of sample.required) {
      if (!doc[field] || String(doc[field]).trim() === '') missing.push(field);
    }
    for (const field of sample.counts) {
      if (!(Number(doc[field]) > 0)) missing.push(`${field}>0`);
    }
  }
  let renderedTitle = null;
  try {
    const html = await (await fetch(`${base}${sample.url}`)).text();
    renderedTitle = html.match(/<title>([\s\S]*?)<\/title>/)?.[1]?.trim() ?? null;
  } catch (error) {
    missing.push(`render: ${error.message}`);
  }
  const cmsTitle = doc?.title?.trim() ?? null;
  const titleMatches = renderedTitle && cmsTitle ? renderedTitle === cmsTitle : false;
  sampleReport.push({label: sample.label, url: sample.url, missing, cmsTitle, renderedTitle, titleMatches});
  if (missing.length) failures.push({item: sample.label, message: `missing ${missing.join(', ')}`});
  if (!titleMatches) failures.push({item: sample.label, message: `rendered title "${renderedTitle}" != CMS title "${cmsTitle}"`});
}

const studioResponse = await fetch(`${base}/studio`, {redirect: 'manual'});
const studioStatus = studioResponse.status;

const report = {
  generatedAt: new Date().toISOString(),
  counts: {
    pageDocs: pageDocs.length,
    productDocs: productDocs.length,
    blogDocs: blogDocs.length,
    productFamilies: productFamilies.length,
    siteSettings: siteSettings.length,
  },
  coverage,
  samples: sampleReport,
  studio: {status: studioStatus},
  siteSettings: siteSettings[0] ?? null,
  failures,
};
fs.writeFileSync(path.join(outDir, 'cms-coverage.json'), JSON.stringify(report, null, 2));

const byLocale = Object.fromEntries(locales.map((locale) => [locale, coverage.filter((row) => row.locale === locale && row.found).length]));
const md = [
  '# CMS coverage (read-only)',
  '',
  `Sanity project: ${projectId}/${dataset}`,
  `Documents: page=${pageDocs.length}, productCategory=${productDocs.length}, blogPost=${blogDocs.length}, productFamily=${productFamilies.length}, siteSettings=${siteSettings.length}`,
  `84-page coverage: EN ${byLocale.en}/28, RU ${byLocale.ru}/28, AR ${byLocale.ar}/28`,
  `Studio: /studio -> ${studioStatus}`,
  '',
  '## Sample field completeness',
  '',
  '| sample | CMS title | rendered title | missing fields |',
  '| --- | --- | --- | --- |',
  ...sampleReport.map(
    (sample) =>
      `| ${sample.label} | ${sample.cmsTitle ?? '-'} | ${sample.renderedTitle ?? '-'} | ${sample.missing.length ? sample.missing.join(', ') : 'none'} |`,
  ),
  '',
  `## Failures: ${failures.length}`,
  '',
  ...(failures.length ? failures.map((item) => `- ${item.item}: ${item.message}`) : ['none']),
].join('\n');
fs.writeFileSync(path.join(outDir, 'cms-coverage.md'), `${md}\n`);

console.log(`coverage EN ${byLocale.en}/28 RU ${byLocale.ru}/28 AR ${byLocale.ar}/28 · studio ${studioStatus} · failures ${failures.length}`);
for (const item of failures.slice(0, 20)) console.log(`- ${item.item}: ${item.message}`);
