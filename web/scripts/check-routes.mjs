import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(__dirname, '..');
const base = (process.env.BASE_URL || 'http://127.0.0.1:3100').replace(/\/$/, '');

const pages = Object.values(JSON.parse(fs.readFileSync(path.join(webRoot, 'content/pages/en.json'), 'utf8')));
const contentPaths = ['/', ...pages.map((page) => page.path)];
const locales = ['', '/ru', '/ar'];

const failures = [];
const check = (condition, message) => {
  if (!condition) failures.push(message);
};

async function get(url) {
  const response = await fetch(`${base}${url}`, {redirect: 'manual'});
  return {status: response.status, location: response.headers.get('location'), html: await response.text()};
}

for (const locale of locales) {
  for (const route of contentPaths) {
    const url = `${locale}${route === '/' ? '' : route}` || '/';
    const {status} = await get(url);
    check(status === 200, `${url}: expected 200, got ${status}`);
  }
}

for (const [url, target] of [
  ['/en', '/'],
  ['/en/products', '/products'],
  ['/en/products/gms', '/products/gms'],
  ['/en/contact?product=gms', '/contact?product=gms'],
]) {
  const {status, location} = await get(url);
  check(status === 301, `${url}: expected 301, got ${status}`);
  const resolved = location ? new URL(location, base).href : location;
  check(resolved === `${base}${target}`, `${url}: expected ${base}${target}, got ${resolved}`);
}

const notFoundCases = [
  {url: '/__missing__', lang: 'en', dir: null, h1: 'Page not found', home: '/'},
  {url: '/ru/__missing__', lang: 'ru', dir: null, h1: 'Страница не найдена', home: '/ru'},
  {url: '/ar/__missing__', lang: 'ar', dir: 'rtl', h1: 'الصفحة غير موجودة', home: '/ar'},
  {url: '/ru/products/__missing__', lang: 'ru', dir: null, h1: 'Страница не найдена', home: '/ru'},
  {url: '/ar/blog/__missing__', lang: 'ar', dir: 'rtl', h1: 'الصفحة غير موجودة', home: '/ar'},
  {url: '/ru/products/foo.bar', lang: 'ru', dir: null, h1: 'Страница не найдена', home: '/ru'},
  {url: '/ar/foo.bar', lang: 'ar', dir: 'rtl', h1: 'الصفحة غير موجودة', home: '/ar'},
];

for (const item of notFoundCases) {
  const {status, html} = await get(item.url);
  check(status === 404, `${item.url}: expected 404, got ${status}`);
  check(new RegExp(`<html[^>]*lang="${item.lang}"`).test(html), `${item.url}: expected lang=${item.lang}`);
  if (item.dir) check(new RegExp(`<html[^>]*dir="${item.dir}"`).test(html), `${item.url}: expected dir=${item.dir}`);
  check(/<meta name="robots" content="noindex/.test(html), `${item.url}: expected noindex`);
  check(!/<link rel="canonical"/.test(html), `${item.url}: canonical must be absent`);
  check(!/hreflang=/i.test(html), `${item.url}: hreflang must be absent`);
  check(new RegExp(`<h1[^>]*>\\s*${item.h1}`).test(html), `${item.url}: expected H1 "${item.h1}"`);
  check(new RegExp(`href="${item.home}"`).test(html), `${item.url}: expected localized home link ${item.home}`);
}

if (failures.length) {
  console.error(`Route checks failed: ${failures.length}`);
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

console.log(`Route checks passed: ${contentPaths.length * locales.length} content URLs, 4 redirects, ${notFoundCases.length} localized 404 cases.`);
