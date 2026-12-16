/**
 * Phase 1 visual baseline: brand-adjusted reference site vs new Next.js site.
 *
 * Prerequisites:
 *   npm run build && npm run start -- -p 3100
 *
 * Usage:
 *   npm run test:visual
 *   NEW_BASE=http://127.0.0.1:3000 npm run test:visual
 *
 * The reference site is copied to a temp directory and brand strings are replaced
 * so that pixel differences only come from the implementation, not from the rename.
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from '@playwright/test';
import pixelmatch from 'pixelmatch';
import {PNG} from 'pngjs';
import {stripDisclaimers} from '../lib/content-transform.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(__dirname, '../..');
const repoRoot = path.resolve(webRoot, '..');
const refSource = path.join(repoRoot, 'website');
const refWorkRoot = path.join('/tmp', 'flaia-visual-reference');
const outDir = path.join(webRoot, 'tests', 'visual', 'baseline');
const locales = ['en', 'ru', 'ar'];
const newBase = (process.env.NEW_BASE || 'http://127.0.0.1:3100').replace(/\/$/, '');
const navBreakpoint = {en: 1001, ru: 1181, ar: 1181};

function replaceBrand(value) {
  return value
    .replace(/Hainan Falaiya Trading Co\.,? Ltd\./g, 'Hainan Flaia Industry Co., Ltd.')
    .replace(/Hainan Falaiya Industry Co\.,? Ltd\./g, 'Hainan Flaia Industry Co., Ltd.')
    .replace(/法莱雅\s*FALAIYA/g, 'Flaia')
    .replace(/法莱雅/g, 'Flaia')
    .replace(/FALAIYA/g, 'Flaia')
    .replace(/Falaiya/g, 'Flaia')
    .replace(/falaiya\.com/g, 'flaiafood.com');
}

function prepareReference() {
  fs.rmSync(refWorkRoot, {recursive: true, force: true});
  fs.cpSync(refSource, refWorkRoot, {recursive: true});
  for (const entry of fs.readdirSync(refWorkRoot, {recursive: true, withFileTypes: true})) {
    if (!entry.isFile()) continue;
    if (!/\.(html|js)$/i.test(entry.name)) continue;
    const file = path.join(entry.parentPath, entry.name);
    let source = replaceBrand(fs.readFileSync(file, 'utf8'));
    if (entry.name.endsWith('.html')) source = stripDisclaimers(source, 'home');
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

function serveReference(root) {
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
    server.listen(0, '127.0.0.1', () => {
      resolve({base: `http://127.0.0.1:${server.address().port}`, close: () => server.close()});
    });
  });
}

const cased = (locale, width, height, name) => ({name, width, height});

function casesFor(locale) {
  const breakpoint = navBreakpoint[locale];
  return [
    cased(locale, 1440, 900, 'desktop'),
    cased(locale, 768, 1024, 'tablet'),
    cased(locale, 390, 844, 'mobile'),
    cased(locale, breakpoint - 2, 900, `breakpoint-${breakpoint - 2}`),
    cased(locale, breakpoint, 900, `breakpoint-${breakpoint}`),
  ];
}

function referencePath(locale) {
  return locale === 'en' ? '/' : `/${locale}/`;
}

function newPath(locale) {
  return locale === 'en' ? '/' : `/${locale}`;
}

function extractDom(kind, locale) {
  return ({kind, locale}) => {
    const base = locale === 'en' ? '' : `/${locale}`;
    const skip = new Set(['script', 'style', 'noscript', 'template', 'link', 'meta', 'next-route-announcer']);
    const attrsToKeep = [
      'id', 'class', 'role', 'type', 'width', 'height', 'alt', 'title', 'hidden',
      'aria-label', 'aria-current', 'aria-hidden', 'aria-expanded', 'aria-controls',
      'aria-roledescription', 'data-product', 'data-social-links', 'lang', 'src', 'href',
    ];
    const normalize = (raw) => {
      let href = (raw || '').trim();
      if (!href) return '';
      if (href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('#')) return href;
      if (/^https?:/i.test(href)) {
        try {
          href = new URL(href).pathname;
        } catch {
          return href;
        }
      }
      href = href.split('?')[0].split('#')[0];
      if (kind === 'reference') {
        if (href.startsWith('../assets/')) href = href.replace('../assets/', '/assets/');
        else if (href.startsWith('assets/')) href = href.replace('assets/', '/assets/');
        else if (href === '../index.html') href = '/';
        else if (href === 'index.html') href = base || '/';
        else if (href === 'ru/index.html' || href === '../ru/index.html') href = '/ru';
        else if (href === 'ar/index.html' || href === '../ar/index.html') href = '/ar';
        else {
          const product = href.match(/^product-([a-z0-9-]+)\.html$/);
          const application = href.match(/^application-([a-z0-9-]+)\.html$/);
          const blog = href.match(/^blog-([a-z0-9-]+)\.html$/);
          if (product) href = `${base}/products/${product[1]}`;
          else if (application) href = `${base}/applications/${application[1]}`;
          else if (blog) href = `${base}/blog/${blog[1]}`;
          else if (/^[a-z-]+\.html$/.test(href)) href = `${base}/${href.replace(/\.html$/, '')}`;
        }
      }
      return href.length > 1 ? href.replace(/\/+$/, '') : href;
    };

    const walk = (element) => {
      const tag = element.tagName.toLowerCase();
      if (element.hasAttribute('hidden') && element.children.length === 0 && !element.textContent.trim()) return null;
      const attrs = {};
      for (const name of attrsToKeep) {
        if (!element.hasAttribute(name)) continue;
        let value = element.getAttribute(name);
        if (value === null || value === '') continue;
        if (name === 'class') value = value.split(/\s+/).filter(Boolean).sort().join(' ');
        if (name === 'href') value = normalize(value);
        if (name === 'src') value = '/' + value.split('/').filter(Boolean).pop().replace(/^falaiya-logo\.webp$/, 'flaia-logo.webp');
        attrs[name] = value;
      }
      const ownText = [...element.childNodes]
        .filter((node) => node.nodeType === 3)
        .map((node) => node.nodeValue)
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();
      const children = [...element.children].filter((child) => !skip.has(child.tagName.toLowerCase()));
      return {tag, attrs, text: ownText, children: children.map(walk).filter(Boolean)};
    };

    return walk(document.body);
  };
}

function diffTrees(ref, next, location = 'body', output = []) {
  if (ref.tag !== next.tag) {
    output.push({path: location, kind: 'tag', reference: ref.tag, next: next.tag});
    return output;
  }
  const refAttrs = JSON.stringify(ref.attrs);
  const nextAttrs = JSON.stringify(next.attrs);
  if (refAttrs !== nextAttrs) {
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
    if (!refChild) {
      output.push({path: childLocation, kind: 'extra-in-next', next: nextChild.tag});
      continue;
    }
    if (!nextChild) {
      output.push({path: childLocation, kind: 'missing-in-next', reference: refChild.tag});
      continue;
    }
    diffTrees(refChild, nextChild, childLocation, output);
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

async function capture(browser, url, viewport, fileBase, kind, locale) {
  const context = await browser.newContext({
    viewport: {width: viewport.width, height: viewport.height},
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
    javaScriptEnabled: true,
  });
  const page = await context.newPage();
  const errors = [];
  const notFound = [];
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('response', (response) => {
    if (response.status() === 404) notFound.push(response.url());
  });
  page.on('console', (message) => {
    if (message.type() === 'error' && !message.text().startsWith('Failed to load resource')) {
      errors.push(`console: ${message.text()}`);
    }
  });

  await page.goto(url, {waitUntil: 'domcontentloaded'});
  await page.waitForSelector('main#main', {state: 'attached'});
  await page.waitForFunction(() => Boolean(document.querySelector('.banner-ui')), null, {timeout: 15000});
  await page.waitForLoadState('load');
  await page.evaluate(async () => {
    for (const image of document.images) image.loading = 'eager';
    const step = Math.max(400, window.innerHeight * 0.8);
    for (let y = 0; y < document.body.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await new Promise((resolve) => setTimeout(resolve, 40));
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
  });
  await page.addStyleTag({
    content:
      '*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important}html{scroll-behavior:auto!important}',
  });
  await page.waitForTimeout(350);

  const png = PNG.sync.read(await page.screenshot({fullPage: true, type: 'png'}));
  await page.screenshot({fullPage: true, type: 'jpeg', quality: 72, path: `${fileBase}.jpg`});
  const dom = await page.evaluate(extractDom(kind, locale), {kind, locale});
  await context.close();

  return {png, dom, errors, notFound};
}

function writeSummary(results) {
  const lines = [
    '# Phase 1 visual baseline',
    '',
    `Generated: ${new Date().toISOString()}`,
    `New site: ${newBase}`,
    '',
    '| Locale | Case | Viewport | Ref height | New height | Δheight | Pixel diff | Diff ratio | DOM diffs |',
    '| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |',
  ];
  for (const item of results) {
    lines.push(
      `| ${item.locale} | ${item.viewport.name} | ${item.viewport.width}×${item.viewport.height} | ` +
        `${item.referenceHeight} | ${item.newHeight} | ${item.heightDelta} | ${item.diffPixels} | ` +
        `${(item.diffRatio * 100).toFixed(3)}% | ${item.dom.diffCount} |`,
    );
  }
  fs.writeFileSync(path.join(outDir, 'summary.md'), `${lines.join('\n')}\n`);
}

async function main() {
  fs.mkdirSync(outDir, {recursive: true});
  prepareReference();
  const server = await serveReference(refWorkRoot);
  let browser;
  const results = [];
  try {
    browser = await chromium.launch(
      process.env.CHROME_PATH ? {executablePath: process.env.CHROME_PATH} : {},
    );
    for (const locale of locales) {
      for (const viewport of casesFor(locale)) {
        const suffix = `${locale}-${viewport.name}-${viewport.width}x${viewport.height}`;
        const reference = await capture(
          browser,
          `${server.base}${referencePath(locale)}`,
          viewport,
          path.join(outDir, `ref-${suffix}`),
          'reference',
          locale,
        );
        const next = await capture(
          browser,
          `${newBase}${newPath(locale)}`,
          viewport,
          path.join(outDir, `new-${suffix}`),
          'next',
          locale,
        );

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
        fs.writeFileSync(path.join(outDir, `diff-${suffix}.png`), PNG.sync.write(diff));

        const domDiff = diffTrees(reference.dom, next.dom).slice(0, 80);
        results.push({
          locale,
          viewport,
          referenceHeight: reference.png.height,
          newHeight: next.png.height,
          heightDelta: next.png.height - reference.png.height,
          diffPixels,
          diffRatio: diffPixels / (width * height),
          dom: {diffCount: domDiff.length, diffs: domDiff},
          errors: {reference: reference.errors, next: next.errors},
          notFound: {reference: reference.notFound, next: next.notFound},
        });
        console.log(
          `${suffix}: ${diffPixels} px (${((diffPixels / (width * height)) * 100).toFixed(3)}%), ` +
            `height ${reference.png.height}→${next.png.height}, DOM diffs ${domDiff.length}` +
            (next.errors.length ? `, errors ${next.errors.length}` : ''),
        );
      }
    }
  } finally {
    if (browser) await browser.close();
    server.close();
  }

  fs.writeFileSync(path.join(outDir, 'results.json'), `${JSON.stringify({generatedAt: new Date().toISOString(), newBase, results}, null, 2)}\n`);
  writeSummary(results);
  console.log(`\nArtifacts: ${path.relative(webRoot, outDir)}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
