/**
 * Local acceptance: routes + SEO metadata for 84 content URLs, /en 301s,
 * localized 404s, sitemap and robots.
 *
 * Usage: node /tmp/accept/audit-seo.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const webRoot = '/workspace/falaiya-tx3umhdh/web';
const outDir = path.join(webRoot, 'tests/audit/local-acceptance');
fs.mkdirSync(outDir, {recursive: true});

const base = (process.env.BASE_URL || 'http://127.0.0.1:3100').replace(/\/$/, '');
const SITE_URL = 'https://www.flaiafood.com';
const locales = ['en', 'ru', 'ar'];

const pages = Object.values(JSON.parse(fs.readFileSync(path.join(webRoot, 'content/pages/en.json'), 'utf8')));
const routes = ['/', ...pages.map((page) => page.path)];

const failures = [];
const fail = (url, message) => failures.push({url, message});

function localePath(locale, route) {
  if (locale === 'en') return route;
  return route === '/' ? `/${locale}` : `/${locale}${route}`;
}

async function get(url, options = {}) {
  const response = await fetch(`${base}${url}`, {redirect: 'manual', ...options});
  const text = await response.text();
  return {
    status: response.status,
    location: response.headers.get('location'),
    headers: Object.fromEntries(response.headers.entries()),
    text,
  };
}

const normUrl = (value) => {
  if (!value) return value;
  try {
    return new URL(value).href;
  } catch {
    return value;
  }
};

const decode = (value) =>
  value
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ');

function attr(html, pattern) {
  const match = html.match(pattern);
  return match ? decode(match[1].trim()) : null;
}

const rows = [];

for (const locale of locales) {
  for (const route of routes) {
    const url = localePath(locale, route);
    const {status, headers, text} = await get(url);
    if (status !== 200) {
      fail(url, `expected 200, got ${status}`);
      continue;
    }

    const title = attr(text, /<title>([\s\S]*?)<\/title>/);
    const description = attr(text, /<meta name="description" content="([^"]*)"/);
    const canonical = attr(text, /<link rel="canonical" href="([^"]*)"/);
    const robots = attr(text, /<meta name="robots" content="([^"]*)"/) ?? '';
    const htmlLang = attr(text, /<html[^>]*lang="([^"]*)"/);
    const htmlDir = attr(text, /<html[^>]*dir="([^"]*)"/);
    const h1s = [...text.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/g)].map((match) =>
      decode(match[1].replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim(),
    );
    const alternates = [...text.matchAll(/<link rel="alternate" hrefLang="([^"]*)" href="([^"]*)"/g)].map(
      (match) => [match[1], decode(match[2])],
    );

    if (!title) fail(url, 'missing <title>');
    if (!description) fail(url, 'missing meta description');
    if (robots.includes('noindex')) fail(url, 'content page must not be noindex');
    if (htmlLang !== locale) fail(url, `html lang=${htmlLang}, expected ${locale}`);
    if (locale === 'ar' && htmlDir !== 'rtl') fail(url, `Arabic page dir=${htmlDir}, expected rtl`);
    if (locale !== 'ar' && htmlDir === 'rtl') fail(url, 'non-Arabic page has dir=rtl');
    if (h1s.length !== 1) fail(url, `expected exactly 1 <h1>, found ${h1s.length}`);
    if (h1s.length === 1 && !h1s[0]) fail(url, 'empty <h1>');

    const expectedCanonical = `${SITE_URL}${url === '/' ? '/' : url}`;
    if (normUrl(canonical) !== normUrl(expectedCanonical)) {
      fail(url, `canonical=${canonical}, expected ${expectedCanonical}`);
    }
    if (canonical && /\/en(\/|$)/.test(canonical)) fail(url, 'canonical must not use /en prefix');

    const expectedAlternates = {
      en: `${SITE_URL}${localePath('en', route)}`,
      ru: `${SITE_URL}${localePath('ru', route)}`,
      ar: `${SITE_URL}${localePath('ar', route)}`,
      'x-default': `${SITE_URL}${localePath('en', route)}`,
    };
    for (const [key, value] of Object.entries(expectedAlternates)) {
      if (!alternates.some(([hreflang, href]) => hreflang === key && normUrl(href) === normUrl(value))) {
        fail(url, `missing hreflang ${key} -> ${value}`);
      }
    }
    if (alternates.length !== 4) fail(url, `expected 4 hreflang links, found ${alternates.length}`);

    rows.push({
      locale,
      url,
      status,
      title,
      description,
      canonical,
      hreflang: Object.fromEntries(alternates),
      h1: h1s[0] ?? null,
      h1Count: h1s.length,
      xRobotsTag: headers['x-robots-tag'] ?? null,
    });
  }
}

// Title/description uniqueness inside each locale.
for (const locale of locales) {
  const scoped = rows.filter((row) => row.locale === locale);
  const byTitle = new Map();
  const byDescription = new Map();
  for (const row of scoped) {
    byTitle.set(row.title, [...(byTitle.get(row.title) ?? []), row.url]);
    byDescription.set(row.description, [...(byDescription.get(row.description) ?? []), row.url]);
  }
  for (const [title, urls] of byTitle) {
    if (urls.length > 1) fail(`${locale}:${urls.join(',')}`, `duplicate title: ${title}`);
  }
  for (const [description, urls] of byDescription) {
    if (urls.length > 1) fail(`${locale}:${urls.join(',')}`, `duplicate description: ${description}`);
  }
}

// /en and /en/* must be 301 to the matching root path, never canonical.
const redirectCases = [
  ['/en', '/'],
  ['/en/', '/'],
  ['/en/about', '/about'],
  ['/en/products', '/products'],
  ['/en/products/gms', '/products/gms'],
  ['/en/blog/choosing-food-emulsifiers', '/blog/choosing-food-emulsifiers'],
  ['/en/contact?product=gms', '/contact?product=gms'],
  ['/en/ru/about', '/ru/about'],
];
const redirectRows = [];
for (const [from, to] of redirectCases) {
  const {status, location} = await get(from);
  const resolved = location ? new URL(location, base) : null;
  const expected = new URL(to, base);
  const ok = status === 301 && resolved && resolved.pathname === expected.pathname && resolved.search === expected.search;
  redirectRows.push({from, expected: to, status, location: resolved?.pathname + (resolved?.search ?? ''), pass: Boolean(ok)});
  if (!ok) fail(from, `expected 301 -> ${to}, got ${status} -> ${resolved?.pathname}`);
}

// Localized 404 pages: 404 + noindex, no canonical, no hreflang.
const notFoundCases = [
  ['/__missing__', 'en', null, 'Page not found', '/'],
  ['/ru/__missing__', 'ru', null, 'Страница не найдена', '/ru'],
  ['/ar/__missing__', 'ar', 'rtl', 'الصفحة غير موجودة', '/ar'],
  ['/ru/products/__missing__', 'ru', null, 'Страница не найдена', '/ru'],
  ['/ar/blog/__missing__', 'ar', 'rtl', 'الصفحة غير موجودة', '/ar'],
];
const notFoundRows = [];
for (const [url, lang, dir, h1, home] of notFoundCases) {
  const {status, text} = await get(url);
  const gotLang = attr(text, /<html[^>]*lang="([^"]*)"/);
  const gotDir = attr(text, /<html[^>]*dir="([^"]*)"/);
  const robots = attr(text, /<meta name="robots" content="([^"]*)"/) ?? '';
  const hasCanonical = /<link rel="canonical"/.test(text);
  const hasHreflang = /hreflang=/.test(text);
  const gotH1 = attr(text, /<h1[^>]*>([\s\S]*?)<\/h1>/)?.replace(/\s+/g, ' ').trim();
  const row = {
    url,
    status,
    lang: gotLang,
    dir: gotDir,
    noindex: /noindex/.test(robots),
    canonical: hasCanonical,
    hreflang: hasHreflang,
    h1: gotH1,
    homeLink: new RegExp(`href="${home}"`).test(text),
  };
  notFoundRows.push(row);
  if (status !== 404) fail(url, `expected 404, got ${status}`);
  if (gotLang !== lang) fail(url, `lang=${gotLang}, expected ${lang}`);
  if (dir && gotDir !== dir) fail(url, `dir=${gotDir}, expected ${dir}`);
  if (!row.noindex) fail(url, 'missing noindex');
  if (hasCanonical) fail(url, 'canonical must be absent');
  if (hasHreflang) fail(url, 'hreflang must be absent');
  if (gotH1 !== h1) fail(url, `H1="${gotH1}", expected "${h1}"`);
  if (!row.homeLink) fail(url, `missing localized home link ${home}`);
}

// sitemap: 84 content URLs, each with 4 hreflang alternates.
const sitemapResponse = await get('/sitemap.xml');
const sitemapUrls = [...sitemapResponse.text.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
const sitemapAlternates = [...sitemapResponse.text.matchAll(/<xhtml:link rel="alternate" hreflang="([^"]+)" href="([^"]+)"\s*\/>/g)];
const sitemapRows = [];
if (sitemapResponse.status !== 200) fail('/sitemap.xml', `expected 200, got ${sitemapResponse.status}`);
if (sitemapUrls.length !== 84) fail('/sitemap.xml', `expected 84 <loc> entries, got ${sitemapUrls.length}`);
for (const locale of locales) {
  for (const route of routes) {
    const expected = `${SITE_URL}${localePath(locale, route)}`;
    const found = sitemapUrls.includes(expected);
    sitemapRows.push({locale, route, expected, found});
    if (!found) fail('/sitemap.xml', `missing ${expected}`);
  }
}
if (sitemapAlternates.length !== 84 * 4) {
  fail('/sitemap.xml', `expected ${84 * 4} hreflang alternates, got ${sitemapAlternates.length}`);
}
for (const url of sitemapUrls) {
  if (/\/en(\/|$)/.test(url)) fail('/sitemap.xml', `sitemap must not contain /en URL: ${url}`);
  if (/\.html$/.test(url)) fail('/sitemap.xml', `sitemap must not contain .html: ${url}`);
}

// robots.txt
const robotsResponse = await get('/robots.txt');
const robotsText = robotsResponse.text;
const robotsChecks = {
  status: robotsResponse.status,
  allowsRoot: /^Allow: \/$/m.test(robotsText),
  disallowsApi: /^Disallow: \/api\/$/m.test(robotsText),
  disallowsStudio: /^Disallow: \/studio\/$/m.test(robotsText),
  sitemap: /^Sitemap: https:\/\/www\.flaiafood\.com\/sitemap\.xml$/m.test(robotsText),
  body: robotsText.trim(),
};
if (robotsResponse.status !== 200) fail('/robots.txt', `expected 200, got ${robotsResponse.status}`);
if (!robotsChecks.allowsRoot) fail('/robots.txt', 'missing Allow: /');
if (!robotsChecks.disallowsApi) fail('/robots.txt', 'missing Disallow: /api/');
if (!robotsChecks.disallowsStudio) fail('/robots.txt', 'missing Disallow: /studio/');
if (!robotsChecks.sitemap) fail('/robots.txt', 'missing sitemap reference');

// Root sitemap must not expose /studio or /api.
if (/\/studio/.test(sitemapResponse.text)) fail('/sitemap.xml', 'sitemap exposes /studio');

const report = {
  base,
  generatedAt: new Date().toISOString(),
  counts: {
    contentUrls: rows.length,
    redirects: redirectRows.length,
    notFound: notFoundRows.length,
    sitemapUrls: sitemapUrls.length,
    sitemapAlternates: sitemapAlternates.length,
  },
  failures,
  pages: rows,
  redirects: redirectRows,
  notFound: notFoundRows,
  sitemap: {status: sitemapResponse.status, entries: sitemapUrls.length, alternates: sitemapAlternates.length},
  robots: robotsChecks,
};

fs.writeFileSync(path.join(outDir, 'routes-seo.json'), JSON.stringify(report, null, 2));

const md = [
  '# Routes + SEO audit',
  '',
  `Base: ${base}`,
  '',
  `- content URLs: ${rows.length} (expected 84)`,
  `- redirects: ${redirectRows.filter((row) => row.pass).length}/${redirectRows.length} pass`,
  `- localized 404: ${notFoundRows.filter((row) => row.status === 404).length}/${notFoundRows.length} return 404`,
  `- sitemap entries: ${sitemapUrls.length}, hreflang alternates: ${sitemapAlternates.length}`,
  `- failures: ${failures.length}`,
  '',
  '## Failures',
  '',
  ...(failures.length ? failures.map((item) => `- ${item.url}: ${item.message}`) : ['none']),
  '',
  '## Per-URL metadata',
  '',
  '| URL | Status | Title | Description | Canonical | H1 |',
  '| --- | --- | --- | --- | --- | --- |',
  ...rows.map(
    (row) =>
      `| ${row.url} | ${row.status} | ${row.title?.replace(/\|/g, '\\|')} | ${(row.description ?? '').slice(0, 80).replace(/\|/g, '\\|')} | ${row.canonical} | ${(row.h1 ?? '').replace(/\|/g, '\\|')} |`,
  ),
].join('\n');
fs.writeFileSync(path.join(outDir, 'routes-seo.md'), `${md}\n`);

console.log(`content URLs: ${rows.length}`);
console.log(`redirects: ${redirectRows.filter((row) => row.pass).length}/${redirectRows.length}`);
console.log(`404 cases: ${notFoundRows.map((row) => `${row.url}=${row.status}`).join(', ')}`);
console.log(`sitemap: ${sitemapUrls.length} urls, ${sitemapAlternates.length} alternates, status ${sitemapResponse.status}`);
console.log(`failures: ${failures.length}`);
for (const item of failures.slice(0, 40)) console.log(`- ${item.url}: ${item.message}`);
process.exit(failures.length ? 1 : 0);
