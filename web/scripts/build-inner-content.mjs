import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {
  countH1,
  decodeEntities,
  extractBodyClass,
  extractJsonLd,
  extractMain,
  replaceBrand,
  rewriteUrls,
  routeFromRefPath,
  routeKeyFromRefPath,
  stripDisclaimers,
  stripContactEnquiry,
  templateForRefPath,
  transformJsonLd,
} from './lib/content-transform.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(__dirname, '..');
const repoRoot = path.resolve(webRoot, '..');
const websiteRoot = path.join(repoRoot, 'website');
const pages = Object.values(JSON.parse(fs.readFileSync(path.join(repoRoot, 'tools', 'pages.json'), 'utf8')));
const outDir = path.join(webRoot, 'content', 'pages');
const locales = ['en', 'ru', 'ar'];

function readReference(refPath) {
  return fs.readFileSync(path.join(websiteRoot, refPath), 'utf8');
}

function bodyExtra(bodyClass) {
  return bodyClass
    .split(/\s+/)
    .filter((name) => name && !['client-preview', 'localized-parity'].includes(name))
    .join(' ');
}

fs.mkdirSync(outDir, {recursive: true});
const summary = [];

for (const locale of locales) {
  const records = pages.filter((page) => {
    const file = page.path.replace(/^(ru|ar)\//, '');
    return page.locale === locale && file !== 'index.html' && file !== 'enquiry.html' && file !== '404.html';
  });
  if (records.length !== 27) {
    throw new Error(`${locale}: expected 27 inner pages, found ${records.length}`);
  }
  const content = {};

  for (const record of records) {
    const refPath = record.path;
    const html = readReference(refPath);
    const template = templateForRefPath(refPath);
    if (!template) throw new Error(`No template for ${refPath}`);

    const main = stripDisclaimers(extractMain(html, refPath), template);
    const contactAdjusted = template === 'contact' ? stripContactEnquiry(main) : main;
    const rewritten = rewriteUrls(replaceBrand(contactAdjusted), locale, refPath);
    const h1 = countH1(rewritten);
    if (h1 !== 1) throw new Error(`${refPath}: expected exactly one H1, found ${h1}`);

    const key = routeKeyFromRefPath(refPath);
    const routePath = routeFromRefPath(refPath);
    if (!routePath) throw new Error(`No route for ${refPath}`);

    content[key] = {
      key,
      path: routePath,
      template,
      bodyExtra: bodyExtra(extractBodyClass(html, refPath)),
      closing: Boolean(record.closing),
      title: decodeEntities(replaceBrand(record.title.trim())),
      description: decodeEntities(replaceBrand(record.description.trim())),
      html: rewritten,
      jsonLd: transformJsonLd(extractJsonLd(html)),
    };
    summary.push({locale, key, path: routePath, template, chars: rewritten.length, jsonLd: content[key].jsonLd.length});
  }

  fs.writeFileSync(path.join(outDir, `${locale}.json`), `${JSON.stringify(content, null, 2)}\n`);
}

fs.writeFileSync(path.join(outDir, 'build-summary.json'), `${JSON.stringify(summary, null, 2)}\n`);

const notFoundMain = stripDisclaimers(extractMain(readReference('404.html'), '404.html'), 'notFound');
const notFoundHtml = rewriteUrls(replaceBrand(notFoundMain), 'en', '404.html');
fs.writeFileSync(
  path.join(webRoot, 'content', 'not-found.ts'),
  `export const notFoundHtml = ${JSON.stringify(notFoundHtml)};\n`,
);

console.log(`Generated ${summary.length} inner pages.`);
console.log(`Per locale: ${locales.map((locale) => `${locale}=${summary.filter((item) => item.locale === locale).length}`).join(', ')}`);
console.log(`Templates: ${[...new Set(summary.map((item) => item.template))].sort().join(', ')}`);
