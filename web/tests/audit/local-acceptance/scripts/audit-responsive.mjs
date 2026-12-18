/**
 * Local acceptance: responsive sweep across 9 widths and 3 locales.
 * Records page-level horizontal overflow, header/nav/switcher geometry,
 * product filter width, table scroll containers and footer width.
 */
import fs from 'node:fs';
import path from 'node:path';
import {chromium} from '@playwright/test';

const webRoot = '/workspace/falaiya-tx3umhdh/web';
const outDir = path.join(webRoot, 'tests/audit/local-acceptance');
const shotDir = path.join(outDir, 'screenshots');
fs.mkdirSync(shotDir, {recursive: true});

const base = 'http://127.0.0.1:3100';
const widths = [320, 360, 390, 430, 601, 834, 1001, 1024, 1440];
const height = 900;
const pages = [
  {key: 'home', path: '/'},
  {key: 'about', path: '/about'},
  {key: 'products', path: '/products'},
  {key: 'product', path: '/products/gms'},
  {key: 'applications', path: '/applications'},
  {key: 'blog', path: '/blog'},
  {key: 'contact', path: '/contact'},
];
const locales = ['en', 'ru', 'ar'];

const rows = [];
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/opt/google/chrome/chrome',
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
});

for (const locale of locales) {
  for (const width of widths) {
    const context = await browser.newContext({viewport: {width, height}, reducedMotion: 'reduce'});
    const page = await context.newPage();
    for (const item of pages) {
      const url = locale === 'en' ? item.path : item.path === '/' ? `/${locale}` : `/${locale}${item.path}`;
      await page.goto(`${base}${url}`, {waitUntil: 'load'});
      await page.waitForSelector('main#main', {state: 'attached'});
      await page.evaluate(async () => {
        for (const image of document.images) image.loading = 'eager';
        if (document.fonts?.ready) await document.fonts.ready;
        window.scrollTo(0, 0);
      });
      await page.waitForTimeout(120);

      const data = await page.evaluate(() => {
        const viewport = document.documentElement.clientWidth;
        const offenders = [];
        const seen = new Set();
        const describe = (element) => {
          const id = element.id ? `#${element.id}` : '';
          const cls = typeof element.className === 'string' && element.className.trim()
            ? `.${element.className.trim().split(/\s+/).slice(0, 2).join('.')}`
            : '';
          return `${element.tagName.toLowerCase()}${id}${cls}`;
        };
        for (const element of document.body.querySelectorAll('*')) {
          const style = getComputedStyle(element);
          if (style.display === 'none' || style.visibility === 'hidden') continue;
          // Elements inside a horizontal scroll container are allowed to overflow.
          let inScroller = false;
          let parent = element.parentElement;
          while (parent && parent !== document.body) {
            const parentStyle = getComputedStyle(parent);
            if (/(auto|scroll)/.test(parentStyle.overflowX)) {
              inScroller = true;
              break;
            }
            parent = parent.parentElement;
          }
          if (inScroller) continue;
          const rect = element.getBoundingClientRect();
          if (rect.width === 0 || rect.height === 0) continue;
          // Fully off-screen elements are the visually hidden honeypot; ignore them.
          if (rect.right <= 0 || (rect.left < -1000 && rect.right < 0)) continue;
          if (rect.right > viewport + 1 || (rect.left < -1 && rect.right > 0)) {
            const key = describe(element);
            if (seen.has(key)) continue;
            seen.add(key);
            offenders.push({
              selector: key,
              left: Math.round(rect.left),
              right: Math.round(rect.right),
              width: Math.round(rect.width),
              overflow: Math.round(rect.right - viewport),
            });
          }
        }
        const rectOf = (selector) => {
          const element = document.querySelector(selector);
          if (!element) return null;
          const rect = element.getBoundingClientRect();
          return {
            x: Math.round(rect.x),
            y: Math.round(rect.y),
            w: Math.round(rect.width),
            h: Math.round(rect.height),
            right: Math.round(rect.right),
            visible: Boolean(rect.width && rect.height),
          };
        };
        const header = document.querySelector('header');
        const navList = document.querySelector('.nav-links, nav ul');
        const navToggle = document.querySelector('.nav-toggle, .menu-toggle, [data-nav-toggle]');
        const filterBar = document.querySelector('.filter-bar');
        const tableScroll = document.querySelector('.table-scroll');
        const trigger = document.querySelector('.language-trigger');
        const triggerRect = trigger?.getBoundingClientRect();
        return {
          viewport,
          docScrollWidth: document.documentElement.scrollWidth,
          bodyScrollWidth: document.body.scrollWidth,
          overflowX: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - viewport,
          offenders: offenders.slice(0, 8),
          header: rectOf('header'),
          navVisible: navList ? getComputedStyle(navList).display !== 'none' : null,
          navToggleVisible: navToggle ? getComputedStyle(navToggle).display !== 'none' : null,
          languageTrigger: rectOf('.language-trigger'),
          languageEndGap: triggerRect ? Math.round(viewport - triggerRect.right) : null,
          filterBar: filterBar
            ? {
                width: Math.round(filterBar.getBoundingClientRect().width),
                right: Math.round(filterBar.getBoundingClientRect().right),
              }
            : null,
          tableScroll: tableScroll
            ? {
                clientWidth: tableScroll.clientWidth,
                scrollWidth: tableScroll.scrollWidth,
                scrollable: tableScroll.scrollWidth > tableScroll.clientWidth,
              }
            : null,
          footer: rectOf('footer'),
          rtl: document.documentElement.dir === 'rtl',
        };
      });

      rows.push({locale, width, page: item.key, url, ...data});

      if (width === 320 || width === 430) {
        await page.screenshot({path: path.join(shotDir, `responsive-${locale}-${item.key}-${width}.png`), fullPage: false});
      }
    }
    await context.close();
  }
}

await browser.close();

const failures = [];
const seenSignatures = new Map();
for (const row of rows) {
  const key = `${row.page}@${row.width}`;
  if (row.overflowX > 0) {
    const signature = `${row.page}|${row.width}|${row.offenders.map((item) => item.selector).join(',')}`;
    if (!seenSignatures.has(signature)) seenSignatures.set(signature, []);
    seenSignatures.get(signature).push(row.locale);
  }
  if (row.languageTrigger && (row.languageTrigger.right > row.viewport + 1 || row.languageTrigger.x < -1)) {
    failures.push({scope: `${row.locale}${row.url}@${row.width}`, message: 'language trigger outside viewport'});
  }
  if (row.languageEndGap !== null && row.languageEndGap < 11) {
    failures.push({
      scope: `${row.locale}${row.url}@${row.width}`,
      message: `language trigger end gap ${row.languageEndGap}px`,
    });
  }
  if (row.header && row.header.h < 44) {
    failures.push({scope: `${row.locale}${row.url}@${row.width}`, message: `header height ${row.header.h}`});
  }
  if (row.footer && row.footer.w > row.viewport + 1) {
    failures.push({scope: `${row.locale}${row.url}@${row.width}`, message: `footer wider than viewport`});
  }
  void key;
}

const overflowGroups = [...seenSignatures.entries()].map(([signature, locales]) => {
  const [page, width, offenders] = signature.split('|');
  const sample = rows.find((row) => row.page === page && String(row.width) === width);
  return {
    page,
    width: Number(width),
    locales: [...new Set(locales)],
    overflowX: sample?.overflowX ?? null,
    offenders: offenders.split(',').filter(Boolean),
    offenderDetail: sample?.offenders ?? [],
  };
});

const report = {base, generatedAt: new Date().toISOString(), widths, pages, rows, overflowGroups, failures};
fs.writeFileSync(path.join(outDir, 'responsive.json'), JSON.stringify(report, null, 2));

const md = [
  '# Responsive sweep',
  '',
  `Widths: ${widths.join(', ')} · pages: ${pages.map((page) => page.key).join(', ')} · locales: EN/RU/AR`,
  `Total measurements: ${rows.length}`,
  '',
  '## Page-level horizontal overflow',
  '',
  ...(overflowGroups.length
    ? overflowGroups.map(
        (group) =>
          `- ${group.page} @ ${group.width}px (${group.locales.join('/')}): overflow ${group.overflowX}px — ${group.offenderDetail
            .map((item) => `${item.selector} [${item.overflow}px]`)
            .join('; ')}`,
      )
    : ['none']),
  '',
  '## Switcher / header / footer',
  '',
  '| page | width | trigger end gap | header h | nav visible | filter bar | table scroll |',
  '| --- | --- | --- | --- | --- | --- | --- |',
  ...rows
    .filter((row) => row.locale === 'en')
    .map(
      (row) =>
        `| ${row.page} | ${row.width} | ${row.languageEndGap} | ${row.header?.h ?? '-'} | ${row.navVisible} | ${row.filterBar ? `${row.filterBar.width}px` : '-'} | ${row.tableScroll ? `${row.tableScroll.scrollable ? 'scrolls' : 'fits'}` : '-'} |`,
    ),
  '',
  `## Geometry failures: ${failures.length}`,
  '',
  ...(failures.length ? failures.map((item) => `- ${item.scope}: ${item.message}`) : ['none']),
].join('\n');
fs.writeFileSync(path.join(outDir, 'responsive.md'), `${md}\n`);

console.log(`measurements=${rows.length} overflowGroups=${overflowGroups.length} geometryFailures=${failures.length}`);
for (const group of overflowGroups) console.log(`overflow ${group.page}@${group.width} (${group.locales.join('/')}) = ${group.overflowX}px :: ${group.offenders.join(', ')}`);
for (const item of failures.slice(0, 20)) console.log(`- ${item.scope}: ${item.message}`);
