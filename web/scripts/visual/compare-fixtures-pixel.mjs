/**
 * Fixture pixel comparison against the server-rendered fallback page.
 *
 * The fallback HTML is fetched from the running production server, and a second
 * copy is created with `<main>` replaced by the Sanity fixture render output.
 * Both are served through a tiny proxy with scripting disabled, so the
 * comparison isolates markup/CSS from client-side enhancements (menu, carousel,
 * catalog filters, social placeholders), which the fallback suite covers.
 *
 * Usage:
 *   node scripts/visual/compare-fixtures-pixel.mjs
 *   node scripts/visual/compare-fixtures-pixel.mjs --key home --locale en
 */
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {chromium} from '@playwright/test';
import pixelmatch from 'pixelmatch';
import {PNG} from 'pngjs';
import {buildBundle, locales, pageList} from '../fixtures/index.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(__dirname, '../..');
const renderRoot = '/tmp/flaia-sanity-render';
const outDir = path.join(webRoot, 'tests', 'visual', 'fixtures-pixel');
const diffDir = path.join(outDir, 'diffs');
const base = (process.env.NEW_BASE || 'http://127.0.0.1:3100').replace(/\/$/, '');
const args = process.argv.slice(2);
const onlyKey = valueOf('--key');
const onlyLocale = valueOf('--locale');
const onlyViewport = valueOf('--viewport');

function valueOf(flag) {
  const index = args.indexOf(flag);
  return index >= 0 ? args[index + 1] : null;
}

const viewports = [
  {name: 'desktop', width: 1440, height: 900},
  {name: 'tablet', width: 768, height: 1024},
  {name: 'mobile', width: 390, height: 844},
];

const freezeCss =
  '<style>*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}html{scroll-behavior:auto!important}</style>';

const pages = new Map();

function compileRenderer() {
  execFileSync(path.join(webRoot, 'node_modules', '.bin', 'tsc'), ['-p', 'tsconfig.fixtures.json'], {
    cwd: webRoot,
    stdio: 'inherit',
  });
  const require = createRequire(import.meta.url);
  delete require.cache[require.resolve(path.join(renderRoot, 'index.js'))];
  return require(path.join(renderRoot, 'index.js'));
}

function urlFor(locale, page) {
  if (locale === 'en') return page.path;
  return page.path === '/' ? `/${locale}` : `/${locale}${page.path}`;
}

function withMain(html, content) {
  const styled = html.replace('</head>', `${freezeCss}</head>`);
  if (content == null) return styled;
  return styled.replace(
    /(<main\b[^>]*>)[\s\S]*?(<\/main>)/,
    (match, open, close) => `${open}${content}${close}`,
  );
}

function serve() {
  const server = http.createServer(async (request, response) => {
    const url = new URL(request.url, 'http://localhost');
    const fixture = pages.get(url.pathname);
    if (fixture) {
      response.writeHead(200, {'content-type': 'text/html; charset=utf-8'});
      response.end(fixture);
      return;
    }
    const upstream = await fetch(`${base}${url.pathname}${url.search}`, {redirect: 'manual'});
    const headers = {};
    upstream.headers.forEach((value, key) => {
      if (!['content-encoding', 'transfer-encoding', 'connection'].includes(key)) headers[key] = value;
    });
    response.writeHead(upstream.status, headers);
    response.end(Buffer.from(await upstream.arrayBuffer()));
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () =>
      resolve({base: `http://127.0.0.1:${server.address().port}`, close: () => server.close()}),
    );
  });
}

function padPng(source, width, height) {
  if (source.width === width && source.height === height) return source;
  const output = new PNG({width, height});
  output.data.fill(255);
  PNG.bitblt(source, output, 0, 0, source.width, source.height, 0, 0);
  return output;
}

async function shoot(browser, url, viewport) {
  const context = await browser.newContext({
    viewport: {width: viewport.width, height: viewport.height},
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
    javaScriptEnabled: false,
  });
  const page = await context.newPage();
  await page.goto(url, {waitUntil: 'load'});
  await page.waitForTimeout(150);
  const png = PNG.sync.read(await page.screenshot({fullPage: true, type: 'png'}));
  await context.close();
  return png;
}

async function main() {
  const renderer = compileRenderer();
  fs.mkdirSync(outDir, {recursive: true});
  const server = await serve();
  const browser = await chromium.launch(
    process.env.CHROME_PATH ? {executablePath: process.env.CHROME_PATH} : {},
  );
  const results = [];
  try {
    const tasks = [];
    for (const locale of locales) {
      if (onlyLocale && locale !== onlyLocale) continue;
      for (const page of pageList(locale)) {
        if (onlyKey && page.key !== onlyKey) continue;
        const route = urlFor(locale, page);
        const response = await fetch(`${base}${route}`);
        if (!response.ok) {
          results.push({locale, key: page.key, viewport: 'fetch', error: `HTTP ${response.status}`});
          continue;
        }
        const source = await response.text();
        let html = '';
        try {
          const bundle = await buildBundle(page.key, locale);
          html = renderer.renderDocument(bundle, {locale, path: page.path});
        } catch (error) {
          results.push({locale, key: page.key, viewport: 'render', error: error.message});
          continue;
        }
        const slug = `${locale}-${page.key}`;
        const beforePath = `/__fixtures/${slug}-before.html`;
        const afterPath = `/__fixtures/${slug}-after.html`;
        pages.set(beforePath, withMain(source, null));
        pages.set(afterPath, withMain(source, html));
        for (const viewport of viewports) {
          if (onlyViewport && viewport.name !== onlyViewport) continue;
          tasks.push({locale, page, slug, beforePath, afterPath, viewport});
        }
      }
    }

    let cursor = 0;
    async function worker() {
      while (cursor < tasks.length) {
        const task = tasks[cursor];
        cursor += 1;
        const {locale, page, slug, beforePath, afterPath, viewport} = task;
        const before = await shoot(browser, `${server.base}${beforePath}`, viewport);
        const after = await shoot(browser, `${server.base}${afterPath}`, viewport);
        const width = Math.max(before.width, after.width);
        const height = Math.max(before.height, after.height);
        const left = padPng(before, width, height);
        const right = padPng(after, width, height);
        const diff = new PNG({width, height});
        diff.data.fill(255);
        const diffPixels = pixelmatch(left.data, right.data, diff.data, width, height, {
          threshold: 0.1,
          includeAA: false,
          diffMask: true,
        });
        let diffFile = null;
        if (diffPixels > 0) {
          fs.mkdirSync(diffDir, {recursive: true});
          diffFile = path.join(diffDir, `${slug}-${viewport.name}.png`);
          fs.writeFileSync(diffFile, PNG.sync.write(diff));
        }
        results.push({
          locale,
          key: page.key,
          path: page.path,
          viewport: viewport.name,
          width,
          height,
          heightDelta: after.height - before.height,
          diffPixels,
          diffRatio: diffPixels / (width * height),
          diffFile,
        });
        console.log(`${locale}/${page.key}/${viewport.name}: ${diffPixels}px`);
      }
    }
    await Promise.all([worker(), worker(), worker()]);
  } finally {
    await browser.close();
    server.close();
  }

  fs.writeFileSync(
    path.join(outDir, 'results.json'),
    `${JSON.stringify({generatedAt: new Date().toISOString(), base, results}, null, 2)}\n`,
  );
  const byPage = new Map();
  for (const item of results) {
    if (!item.viewport || item.error) continue;
    const key = `${item.locale}/${item.key}`;
    const current = byPage.get(key) || {locale: item.locale, key: item.key, path: item.path, max: 0, delta: 0};
    current.max = Math.max(current.max, item.diffPixels);
    current.delta = Math.max(current.delta, Math.abs(item.heightDelta));
    byPage.set(key, current);
  }
  const rows = [...byPage.values()].sort(
    (a, b) => locales.indexOf(a.locale) - locales.indexOf(b.locale) || a.key.localeCompare(b.key),
  );
  const lines = [
    '# Sanity fixture render: pixel parity',
    '',
    `Generated: ${new Date().toISOString()}`,
    `Cases: ${results.filter((item) => item.viewport && !item.error).length} (28 pages x 3 locales x 3 viewports)`,
    `Pages with pixel diff: ${rows.filter((row) => row.max > 0).length}`,
    `Render errors: ${results.filter((item) => item.error).length}`,
    '',
    '| Locale | Page | Max pixel diff | Max height delta |',
    '| --- | --- | ---: | ---: |',
    ...rows.map((row) => `| ${row.locale} | ${row.key} | ${row.max} | ${row.delta} |`),
  ];
  fs.writeFileSync(path.join(outDir, 'summary.md'), `${lines.join('\n')}\n`);
  const failing = results.filter((item) => item.error || item.diffPixels > 0);
  console.log(`done: ${results.length} cases, ${failing.length} with pixel diffs or errors`);
  process.exitCode = failing.length ? 1 : 0;
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
