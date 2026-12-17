/**
 * DOM inventory for the 28 reference pages.
 *
 * Walks the checked-in <main> snapshot with node-html-parser and records every
 * element: tag, class list, retained attributes, own text, direct child count.
 * The result is used to compare the reference DOM against the Sanity schema
 * field set (v2.5 -> v2.6 audit) without hand-copying pages.
 *
 * Usage:
 *   node tests/audit/dom-inventory.mjs           # writes dom-inventory.{json,md}
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {parse} from 'node-html-parser';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(__dirname, '../..');
const locales = ['en', 'ru', 'ar'];

const ATTRS = [
  'id', 'class', 'role', 'type', 'width', 'height', 'alt', 'title', 'hidden',
  'aria-label', 'aria-current', 'aria-expanded', 'aria-controls', 'aria-roledescription',
  'aria-pressed', 'data-product', 'data-social-links', 'data-image-slot', 'data-search',
  'data-apps', 'data-review', 'lang', 'src', 'href', 'action', 'method', 'disabled',
  'name', 'placeholder', 'value', 'tabindex', 'loading', 'rel', 'target', 'for',
];

function pages(locale) {
  const json = JSON.parse(fs.readFileSync(path.join(webRoot, 'content', 'pages', `${locale}.json`), 'utf8'));
  const list = [{key: 'home', template: 'home', path: '/', html: fs.readFileSync(path.join(webRoot, 'content', 'home', `${locale}.html`), 'utf8')}];
  for (const page of Object.values(json)) list.push(page);
  return list;
}

function attrsOf(element) {
  const out = {};
  for (const name of ATTRS) {
    if (!element.hasAttribute(name)) continue;
    let value = element.getAttribute(name);
    if (value === null || value === '') continue;
    if (name === 'class') value = value.split(/\s+/).filter(Boolean).sort().join(' ');
    out[name] = value;
  }
  return out;
}

function ownText(element) {
  return element.childNodes
    .filter((node) => node.nodeType === 3)
    .map((node) => node.text)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function walk(element, location, out) {
  const tag = element.tagName?.toLowerCase();
  if (!tag) return;
  const children = element.childNodes.filter((node) => node.nodeType === 1);
  const entry = {
    path: location,
    tag,
    attrs: attrsOf(element),
    text: ownText(element),
    children: children.length,
  };
  out.push(entry);
  children.forEach((child, index) => walk(child, `${location}>${child.tagName.toLowerCase()}[${index}]`, out));
}

function inventory(html) {
  const root = parse(html ?? '', {comment: false});
  const out = [];
  const top = root.childNodes.filter((node) => node.nodeType === 1);
  top.forEach((element, index) => walk(element, `main>${element.tagName.toLowerCase()}[${index}]`, out));
  return out;
}

function signature(entries) {
  return entries.map((entry) => `${entry.tag}${entry.attrs.class ? '.' + entry.attrs.class.split(' ').join('.') : ''}`).join('|');
}

function selector(entry) {
  return `${entry.tag}${entry.attrs.class ? '.' + entry.attrs.class.split(' ').join('.') : ''}`;
}

const data = {};
for (const locale of locales) {
  data[locale] = {};
  for (const page of pages(locale)) {
    data[locale][page.key] = {
      template: page.template,
      path: page.path,
      nodes: inventory(page.html),
    };
  }
}

fs.mkdirSync(__dirname, {recursive: true});
fs.writeFileSync(path.join(__dirname, 'dom-inventory.json'), `${JSON.stringify(data, null, 2)}\n`);

// Structural comparison across locales: same page key must have the same tree.
const structural = [];
for (const key of Object.keys(data.en)) {
  const sigs = locales.map((locale) => signature(data[locale][key]?.nodes ?? []));
  structural.push({key, same: sigs.every((sig) => sig === sigs[0]), counts: sigs.map((sig) => sig.split('|').length)});
}

// Per-template selector frequency for product/application variants.
const groups = {product: [], application: [], blogPost: [], page: []};
for (const key of Object.keys(data.en)) {
  const entry = data.en[key];
  if (entry.template === 'product') groups.product.push(key);
  else if (entry.template === 'application') groups.application.push(key);
  else if (entry.template === 'blogPost') groups.blogPost.push(key);
}
function variance(keys) {
  const maps = keys.map((key) => new Set(data.en[key].nodes.map(selector)));
  const union = new Set(maps.flatMap((map) => [...map]));
  return [...union]
    .map((sel) => ({selector: sel, present: maps.map((map) => (map.has(sel) ? 1 : 0))}))
    .filter((row) => !row.present.every((value) => value === 1))
    .map((row) => ({selector: row.selector, count: row.present.reduce((a, b) => a + b, 0)}));
}
const variances = {
  product: variance(groups.product),
  application: variance(groups.application),
  blogPost: variance(groups.blogPost),
};

const lines = [
  '# Reference DOM inventory (28 pages)',
  '',
  `Generated: ${new Date().toISOString()}`,
  '',
  '## Nodes per page',
  '',
  '| Key | Template | Path | Nodes |',
  '| --- | --- | --- | ---: |',
  ...Object.keys(data.en).map((key) => `| ${key} | ${data.en[key].template} | ${data.en[key].path} | ${data.en[key].nodes.length} |`),
  '',
  '## Locale structure parity',
  '',
  '| Key | Same tree in en/ru/ar | Node counts |',
  '| --- | --- | --- |',
  ...structural.map((row) => `| ${row.key} | ${row.same ? 'yes' : 'NO'} | ${row.counts.join(' / ')} |`),
  '',
  '## Selector variance inside a template family',
  '',
  '### product (11 pages)',
  '',
  '| Selector | Pages containing it |',
  '| --- | ---: |',
  ...variances.product.map((row) => `| \`${row.selector}\` | ${row.count}/11 |`),
  '',
  '### application (6 pages)',
  '',
  '| Selector | Pages containing it |',
  '| --- | ---: |',
  ...variances.application.map((row) => `| \`${row.selector}\` | ${row.count}/6 |`),
  '',
  '### blogPost (3 pages)',
  '',
  '| Selector | Pages containing it |',
  '| --- | ---: |',
  ...variances.blogPost.map((row) => `| \`${row.selector}\` | ${row.count}/3 |`),
  '',
];
fs.writeFileSync(path.join(__dirname, 'dom-inventory.md'), lines.join('\n'));

console.log(`pages: ${Object.keys(data.en).length}`);
for (const row of structural.filter((row) => !row.same)) console.log(`STRUCTURE DIFF ${row.key}: ${row.counts.join(' / ')}`);
console.log('variance product', JSON.stringify(variances.product));
console.log('variance application', JSON.stringify(variances.application));
console.log('variance blogPost', JSON.stringify(variances.blogPost));
