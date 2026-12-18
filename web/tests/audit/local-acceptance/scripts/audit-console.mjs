/**
 * Local acceptance: console/hydration errors, broken images and layout sanity
 * on the production build for a representative page set in all locales.
 */
import fs from 'node:fs';
import path from 'node:path';
import {chromium} from '@playwright/test';

const webRoot = '/workspace/falaiya-tx3umhdh/web';
const outDir = path.join(webRoot, 'tests/audit/local-acceptance');
fs.mkdirSync(outDir, {recursive: true});

const base = 'http://127.0.0.1:3100';
const pages = [
  {key: 'home', path: '/'},
  {key: 'product', path: '/products/gms'},
  {key: 'blog', path: '/blog'},
  {key: 'blogPost', path: '/blog/choosing-food-emulsifiers'},
  {key: 'contact', path: '/contact'},
];
const locales = ['en', 'ru', 'ar'];

const rows = [];
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/opt/google/chrome/chrome',
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});

for (const locale of locales) {
  for (const item of pages) {
    const url = locale === 'en' ? item.path : item.path === '/' ? `/${locale}` : `/${locale}${item.path}`;
    const context = await browser.newContext({viewport: {width: 1440, height: 900}});
    const page = await context.newPage();
    const pageErrors = [];
    const consoleErrors = [];
    page.on('pageerror', (error) => pageErrors.push(error.message));
    page.on('console', (message) => {
      if (message.type() !== 'error') return;
      const text = message.text();
      // Resource-level 4xx logs are reported separately via the image check.
      if (/Failed to load resource/.test(text)) return;
      consoleErrors.push(text);
    });

    await page.goto(`${base}${url}`, {waitUntil: 'load'});
    await page.waitForSelector('main#main', {state: 'attached'});
    await page.evaluate(async () => {
      for (const image of document.images) image.loading = 'eager';
      const step = Math.max(400, window.innerHeight * 0.8);
      for (let y = 0; y < document.body.scrollHeight; y += step) {
        window.scrollTo(0, y);
        await new Promise((resolve) => setTimeout(resolve, 20));
      }
      window.scrollTo(0, 0);
      await Promise.all(
        [...document.images].map((image) =>
          image.complete
            ? Promise.resolve()
            : new Promise((resolve) => {
                image.addEventListener('load', resolve, {once: true});
                image.addEventListener('error', resolve, {once: true});
                setTimeout(resolve, 8000);
              }),
        ),
      );
      if (document.fonts?.ready) await document.fonts.ready;
    });
    await page.waitForTimeout(400);

    const data = await page.evaluate(() => ({
      brokenImages: [...document.images]
        .filter((image) => image.complete && image.naturalWidth === 0)
        .map((image) => image.currentSrc || image.src),
      missingAlt: [...document.images].filter((image) => !image.hasAttribute('alt')).length,
      h1Count: document.querySelectorAll('h1').length,
      overflowX: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - document.documentElement.clientWidth,
      status: document.readyState,
    }));

    rows.push({locale, page: item.key, url, pageErrors, consoleErrors, ...data});
    await context.close();
  }
}

await browser.close();

const failures = [];
for (const row of rows) {
  if (row.pageErrors.length) failures.push({scope: `${row.locale}${row.url}`, message: `pageerror: ${row.pageErrors[0]}`});
  if (row.consoleErrors.length) failures.push({scope: `${row.locale}${row.url}`, message: `console: ${row.consoleErrors[0]}`});
  if (row.brokenImages.length) failures.push({scope: `${row.locale}${row.url}`, message: `broken images: ${row.brokenImages.length}`});
  if (row.missingAlt > 0) failures.push({scope: `${row.locale}${row.url}`, message: `images missing alt: ${row.missingAlt}`});
  if (row.h1Count !== 1) failures.push({scope: `${row.locale}${row.url}`, message: `h1 count ${row.h1Count}`});
  if (row.overflowX > 0) failures.push({scope: `${row.locale}${row.url}`, message: `page overflow ${row.overflowX}px`});
}

fs.writeFileSync(
  path.join(outDir, 'console-runtime.json'),
  JSON.stringify({base, generatedAt: new Date().toISOString(), rows, failures}, null, 2),
);
const md = [
  '# Console / runtime check (production build)',
  '',
  `Pages: ${pages.map((page) => page.key).join(', ')} × EN/RU/AR = ${rows.length} loads`,
  '',
  '| page | JS errors | console errors | broken images | missing alt | h1 | overflowX |',
  '| --- | --- | --- | --- | --- | --- | --- |',
  ...rows.map(
    (row) =>
      `| ${row.locale}${row.url} | ${row.pageErrors.length} | ${row.consoleErrors.length} | ${row.brokenImages.length} | ${row.missingAlt} | ${row.h1Count} | ${row.overflowX} |`,
  ),
  '',
  `## Failures: ${failures.length}`,
  '',
  ...(failures.length ? failures.map((item) => `- ${item.scope}: ${item.message}`) : ['none']),
].join('\n');
fs.writeFileSync(path.join(outDir, 'console-runtime.md'), `${md}\n`);

console.log(`loads=${rows.length} failures=${failures.length}`);
for (const item of failures.slice(0, 20)) console.log(`- ${item.scope}: ${item.message}`);
