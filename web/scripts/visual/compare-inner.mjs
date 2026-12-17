/**
 * Inner-page visual + DOM baseline: brand/D07-normalized reference vs new site.
 *
 * The reference copy has only approved changes applied (brand rename, D07
 * disclaimer removal, clean URLs) so pixel diffs isolate unintended changes.
 *
 * Usage:
 *   npm run build && PORT=3100 npm run start
 *   CHROME_PATH=/opt/google/chrome/chrome node scripts/visual/compare-inner.mjs
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from '@playwright/test';
import pixelmatch from 'pixelmatch';
import {PNG} from 'pngjs';
import {
  prepareContactForm,
  replaceBrand,
  rewriteUrls,
  stripContactEnquiry,
  stripDisclaimers,
  templateForRefPath,
  updatePrivacyFacts,
} from '../lib/content-transform.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(__dirname, '../..');
const repoRoot = path.resolve(webRoot, '..');
const refSource = path.join(repoRoot, 'website');
const refWorkRoot = path.join('/tmp', 'flaia-inner-reference');
const outDir = path.join(webRoot, 'tests', 'visual', 'inner');
const diffDir = path.join(outDir, 'diffs');
const newBase = (process.env.NEW_BASE || 'http://127.0.0.1:3100').replace(/\/$/, '');
const locales = ['en', 'ru', 'ar'];
const navBreakpoint = {en: 1001, ru: 1181, ar: 1181};

const pages = [
  {key: 'home', path: '/'},
  ...Object.values(JSON.parse(fs.readFileSync(path.join(webRoot, 'content', 'pages', 'en.json'), 'utf8'))).map(
    (page) => ({key: page.key, path: page.path}),
  ),
];

function prepareReference() {
  fs.rmSync(refWorkRoot, {recursive: true, force: true});
  fs.cpSync(refSource, refWorkRoot, {recursive: true});
  fs.copyFileSync(
    path.join(webRoot, 'styles', 'url-compat.css'),
    path.join(refWorkRoot, '__url-compat.css'),
  );
  for (const entry of fs.readdirSync(refWorkRoot, {recursive: true, withFileTypes: true})) {
    if (!entry.isFile() || !/\.(html|js)$/i.test(entry.name)) continue;
    const file = path.join(entry.parentPath, entry.name);
    let source = fs.readFileSync(file, 'utf8');
    if (entry.name.endsWith('.js')) {
      // Static server serves the copy at the same paths; make the image-slot
      // fallback absolute so RU/AR nested pages resolve /assets/ correctly.
      source = replaceBrand(source).replace(": 'assets/';", ": '/assets/';");
      fs.writeFileSync(file, source);
      continue;
    }
    const relative = path.relative(refWorkRoot, file).split(path.sep).join('/');
    const locale = relative.startsWith('ru/') ? 'ru' : relative.startsWith('ar/') ? 'ar' : 'en';
    const template = relative === '404.html' ? 'notFound' : templateForRefPath(relative) || 'home';
    source = replaceBrand(source);
    source = stripDisclaimers(source, template);
    if (template === 'contact') source = stripContactEnquiry(source);
    source = rewriteUrls(source, locale, relative);
    if (template === 'contact') source = prepareContactForm(source);
    if (template === 'privacy') source = updatePrivacyFacts(source, locale);
    source = source.replace('</head>', '<link rel="stylesheet" href="/__url-compat.css"></head>');
    fs.writeFileSync(file, source);
  }
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

function serveStatic(root) {
  const server = http.createServer((request, response) => {
    const url = new URL(request.url, 'http://localhost');
    let file = path.join(root, decodeURIComponent(url.pathname));
    if (!file.startsWith(root)) {
      response.writeHead(403).end();
      return;
    }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    if (!fs.existsSync(file)) {
      response.writeHead(404).end();
      return;
    }
    response.writeHead(200, {'content-type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream'});
    fs.createReadStream(file).pipe(response);
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () =>
      resolve({base: `http://127.0.0.1:${server.address().port}`, close: () => server.close()}),
    );
  });
}

function viewportCases(locale) {
  const breakpoint = navBreakpoint[locale];
  return [
    {name: 'desktop', width: 1440, height: 900},
    {name: 'tablet', width: 768, height: 1024},
    {name: 'mobile', width: 390, height: 844},
    {name: `bp-${breakpoint - 2}`, width: breakpoint - 2, height: 900},
    {name: `bp-${breakpoint}`, width: breakpoint, height: 900},
  ];
}

function referenceUrl(locale, page) {
  if (page.key === 'home') return locale === 'en' ? '/' : `/${locale}/`;
  return `/${locale === 'en' ? '' : `${locale}/`}${page.key}.html`;
}

function newUrl(locale, page) {
  if (locale === 'en') return page.path;
  return page.path === '/' ? `/${locale}` : `/${locale}${page.path}`;
}

function extractDom() {
  const skip = new Set(['script', 'style', 'noscript', 'template', 'link', 'meta', 'next-route-announcer']);
  const attrsToKeep = [
    'id', 'class', 'role', 'type', 'width', 'height', 'alt', 'title', 'hidden',
    'aria-label', 'aria-current', 'aria-hidden', 'aria-expanded', 'aria-controls',
    'aria-roledescription', 'aria-pressed', 'data-product', 'data-social-links',
    'lang', 'src', 'href', 'action', 'method', 'disabled',
  ];

  const walk = (element) => {
    const tag = element.tagName.toLowerCase();
    if (element.hasAttribute('hidden') && element.children.length === 0 && !element.textContent.trim()) return null;
    const attrs = {};
    for (const name of attrsToKeep) {
      if (!element.hasAttribute(name)) continue;
      let value = element.getAttribute(name);
      if (value === null || value === '') continue;
      if (name === 'class') value = value.split(/\s+/).filter(Boolean).sort().join(' ');
      if (name === 'src') value = '/' + value.split('/').filter(Boolean).pop().replace(/^falaiya-logo\.webp$/, 'flaia-logo.webp');
      if (name === 'href' || name === 'action') value = value.split('?')[0].split('#')[0];
      attrs[name] = value;
    }
    const ownText = [...element.childNodes]
      .filter((node) => node.nodeType === 3)
      .map((node) => node.nodeValue)
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
    const children = [...element.children]
      .filter((child) => !skip.has(child.tagName.toLowerCase()))
      .map(walk)
      .filter(Boolean);
    return {tag, attrs, text: ownText, children};
  };

  return walk(document.body);
}

function diffTrees(ref, next, location = 'body', output = []) {
  if (ref.tag !== next.tag) {
    output.push({path: location, kind: 'tag', reference: ref.tag, next: next.tag});
    return output;
  }
  if (JSON.stringify(ref.attrs) !== JSON.stringify(next.attrs)) {
    output.push({path: location, kind: 'attrs', reference: ref.attrs, next: next.attrs});
  }
  if (ref.text !== next.text) {
    output.push({path: location, kind: 'text', reference: ref.text, next: next.text});
  }
  const length = Math.max(ref.children.length, next.children.length);
  for (let index = 0; index < length; index += 1) {
    const refChild = ref.children[index];
    const nextChild = next.children[index];
    const childLocation = `${location} > ${(refChild || nextChild).tag}[${index}]`;
    if (!refChild) output.push({path: childLocation, kind: 'extra-in-next', next: nextChild.tag});
    else if (!nextChild) output.push({path: childLocation, kind: 'missing-in-next', reference: refChild.tag});
    else diffTrees(refChild, nextChild, childLocation, output);
  }
  return output;
}

function countNodes(node) {
  return 1 + node.children.reduce((sum, child) => sum + countNodes(child), 0);
}

function padPng(source, width, height) {
  if (source.width === width && source.height === height) return source;
  const output = new PNG({width, height});
  output.data.fill(255);
  PNG.bitblt(source, output, 0, 0, source.width, source.height, 0, 0);
  return output;
}

async function capture(browser, url, viewport) {
  const context = await browser.newContext({
    viewport: {width: viewport.width, height: viewport.height},
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error' && !message.text().startsWith('Failed to load resource')) {
      errors.push(`console: ${message.text()}`);
    }
  });

  await page.goto(url, {waitUntil: 'domcontentloaded'});
  await page.waitForSelector('main#main', {state: 'attached'});
  await page.waitForLoadState('load');
  await page.evaluate(async () => {
    for (const image of document.images) image.loading = 'eager';
    const step = Math.max(400, window.innerHeight * 0.8);
    for (let y = 0; y < document.body.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((resolve) => setTimeout(resolve, 25));
    }
    window.scrollTo(0, 0);
    await Promise.all(
      [...document.images].map((image) =>
        image.complete
          ? Promise.resolve()
          : new Promise((resolve) => {
              image.addEventListener('load', resolve, {once: true});
              image.addEventListener('error', resolve, {once: true});
            }),
      ),
    );
    if (document.fonts?.ready) await document.fonts.ready;
  });
  await page.addStyleTag({
    content:
      '*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}html{scroll-behavior:auto!important}',
  });
  await page.waitForTimeout(250);

  const png = PNG.sync.read(await page.screenshot({fullPage: true, type: 'png'}));
  const dom = await page.evaluate(extractDom);
  await context.close();
  return {png, dom, errors};
}

async function compareOne(browser, locale, page, viewport, refBase) {
  const suffix = `${locale}-${page.key}-${viewport.name}`;
  const reference = await capture(browser, `${refBase}${referenceUrl(locale, page)}`, viewport);
  const next = await capture(browser, `${newBase}${newUrl(locale, page)}`, viewport);
  const width = Math.max(reference.png.width, next.png.width);
  const height = Math.max(reference.png.height, next.png.height);
  const refPng = padPng(reference.png, width, height);
  const nextPng = padPng(next.png, width, height);
  const diff = new PNG({width, height});
  diff.data.fill(255);
  const diffPixels = pixelmatch(refPng.data, nextPng.data, diff.data, width, height, {
    threshold: 0.1,
    includeAA: false,
    diffMask: true,
  });

  let diffFile = null;
  if (diffPixels > 0) {
    fs.mkdirSync(diffDir, {recursive: true});
    diffFile = path.join(diffDir, `${suffix}.png`);
    fs.writeFileSync(diffFile, PNG.sync.write(diff));
  }

  const domDiffs = diffTrees(reference.dom, next.dom);
  return {
    locale,
    key: page.key,
    path: page.path,
    viewport,
    referenceHeight: reference.png.height,
    newHeight: next.png.height,
    heightDelta: next.png.height - reference.png.height,
    diffPixels,
    diffRatio: diffPixels / (width * height),
    diffFile,
    dom: {diffCount: domDiffs.length, diffs: domDiffs.slice(0, 20)},
    errors: {reference: reference.errors, next: next.errors},
  };
}

function writeSummary(results) {
  const byPage = new Map();
  for (const item of results) {
    const key = `${item.locale}/${item.key}`;
    const current = byPage.get(key) || {
      locale: item.locale,
      key: item.key,
      path: item.path,
      maxDiff: 0,
      maxDom: 0,
      heightDeltas: [],
      errors: 0,
    };
    current.maxDiff = Math.max(current.maxDiff, item.diffPixels);
    current.maxDom = Math.max(current.maxDom, item.dom.diffCount);
    current.heightDeltas.push(item.heightDelta);
    current.errors += item.errors.reference.length + item.errors.next.length;
    byPage.set(key, current);
  }

  const rows = [...byPage.values()].sort((a, b) => a.locale.localeCompare(b.locale) || a.key.localeCompare(b.key));
  const lines = [
    '# Inner pages visual + DOM baseline',
    '',
    `Generated: ${new Date().toISOString()}`,
    `New site: ${newBase}`,
    `Cases: ${results.length} (28 pages × 3 locales × 5 viewports)`,
    `Pages with pixel diff: ${rows.filter((row) => row.maxDiff > 0).length}`,
    `Pages with DOM diff: ${rows.filter((row) => row.maxDom > 0).length}`,
    '',
    'D07 disclaimer removals are normalized in the reference copy and listed separately in the delivery report.',
    '',
    '| Locale | Page | Route | Max pixel diff | Max DOM diffs | Height deltas |',
    '| --- | --- | --- | ---: | ---: | --- |',
    ...rows.map(
      (row) =>
        `| ${row.locale} | ${row.key} | ${row.path} | ${row.maxDiff} | ${row.maxDom} | ${row.heightDeltas.join(', ')} |`,
    ),
  ];
  fs.writeFileSync(path.join(outDir, 'summary.md'), `${lines.join('\n')}\n`);
}

async function main() {
  fs.mkdirSync(outDir, {recursive: true});
  prepareReference();
  const server = await serveStatic(refWorkRoot);
  let browser;
  const results = [];
  try {
    browser = await chromium.launch({
      ...(process.env.CHROME_PATH ? {executablePath: process.env.CHROME_PATH} : {}),
      // Optional proxy so CDN-hosted CMS images load in restricted networks.
      ...(process.env.CHROME_PROXY
        ? {proxy: {server: process.env.CHROME_PROXY, bypass: '127.0.0.1,localhost'}}
        : {}),
    });
    const jobs = [];
    for (const locale of locales) {
      for (const page of pages) {
        for (const viewport of viewportCases(locale)) {
          jobs.push({locale, page, viewport});
        }
      }
    }

    const concurrency = 3;
    let cursor = 0;
    let completed = 0;
    async function worker() {
      while (cursor < jobs.length) {
        const job = jobs[cursor];
        cursor += 1;
        const result = await compareOne(browser, job.locale, job.page, job.viewport, server.base);
        results.push(result);
        completed += 1;
        if (completed % 20 === 0 || completed === jobs.length) {
          console.log(`progress ${completed}/${jobs.length}`);
        }
      }
    }
    await Promise.all(Array.from({length: concurrency}, () => worker()));
  } finally {
    if (browser) await browser.close();
    server.close();
  }

  results.sort(
    (a, b) =>
      locales.indexOf(a.locale) - locales.indexOf(b.locale) ||
      pages.findIndex((page) => page.key === a.key) - pages.findIndex((page) => page.key === b.key) ||
      a.viewport.width - b.viewport.width,
  );
  fs.writeFileSync(path.join(outDir, 'results.json'), `${JSON.stringify({generatedAt: new Date().toISOString(), newBase, results}, null, 2)}\n`);
  writeSummary(results);

  const failed = results.filter((item) => item.diffPixels > 0 || item.dom.diffCount > 0);
  console.log(`done: ${results.length} cases, failures ${failed.length}`);
  if (failed.length) {
    console.log(JSON.stringify(failed.slice(0, 3).map((item) => ({locale: item.locale, key: item.key, viewport: item.viewport.name, diff: item.diffPixels, dom: item.dom.diffCount, diffs: item.dom.diffs.slice(0, 2)})), null, 2));
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
