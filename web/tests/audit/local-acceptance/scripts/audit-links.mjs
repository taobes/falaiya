/**
 * Local acceptance: internal link crawl + image/asset availability + alt text.
 */
import fs from 'node:fs';
import path from 'node:path';

const webRoot = '/workspace/falaiya-tx3umhdh/web';
const outDir = path.join(webRoot, 'tests/audit/local-acceptance');
fs.mkdirSync(outDir, {recursive: true});

const base = (process.env.BASE_URL || 'http://127.0.0.1:3100').replace(/\/$/, '');
const locales = ['en', 'ru', 'ar'];
const pages = Object.values(JSON.parse(fs.readFileSync(path.join(webRoot, 'content/pages/en.json'), 'utf8')));
const routes = ['/', ...pages.map((page) => page.path)];
const urls = locales.flatMap((locale) =>
  routes.map((route) => (locale === 'en' ? route : route === '/' ? `/${locale}` : `/${locale}${route}`)),
);

const failures = [];
const fail = (url, message) => failures.push({url, message});
const decode = (value) =>
  value.replace(/&amp;/g, '&').replace(/&#x2F;/g, '/').replace(/&quot;/g, '"').replace(/&#x27;/g, "'");

async function get(url) {
  const response = await fetch(url, {redirect: 'manual'});
  const text = response.headers.get('content-type')?.includes('text/html') ? await response.text() : '';
  return {status: response.status, location: response.headers.get('location'), text, type: response.headers.get('content-type')};
}

const hrefSet = new Map();
const imageSet = new Map();
const altIssues = [];
let imgTotal = 0;
let externalLinks = 0;
let internalLinks = 0;
let mailtoLinks = 0;
let telLinks = 0;

for (const url of urls) {
  const {status, text} = await get(`${base}${url}`);
  if (status !== 200) {
    fail(url, `page status ${status}`);
    continue;
  }

  for (const match of text.matchAll(/<a\b[^>]*href="([^"]*)"[^>]*>/g)) {
    const href = decode(match[1]);
    if (!href || href.startsWith('#')) continue;
    if (href.startsWith('mailto:')) {
      mailtoLinks += 1;
      if (!/^mailto:[^@]+@flaiafood\.com$/.test(href.split('?')[0])) {
        fail(url, `mailto not on @flaiafood.com: ${href}`);
      }
      continue;
    }
    if (href.startsWith('tel:')) {
      telLinks += 1;
      continue;
    }
    if (/^https?:\/\//.test(href)) {
      externalLinks += 1;
      continue;
    }
    internalLinks += 1;
    const resolved = new URL(href, `${base}${url}`);
    const key = resolved.pathname + resolved.search;
    if (!hrefSet.has(key)) hrefSet.set(key, new Set());
    hrefSet.get(key).add(url);
  }

  // Images: src + srcset candidates + <source>
  const imgTags = [...text.matchAll(/<img\b[^>]*>/g)].map((match) => match[0]);
  imgTotal += imgTags.length;
  for (const tag of imgTags) {
    const src = tag.match(/\bsrc="([^"]*)"/)?.[1];
    const alt = tag.match(/\balt="([^"]*)"/)?.[1];
    if (src) {
      const resolved = decode(src);
      const key = resolved.startsWith('http') ? resolved : new URL(resolved, `${base}${url}`).href;
      if (!imageSet.has(key)) imageSet.set(key, new Set());
      imageSet.get(key).add(url);
    }
    if (alt === undefined) altIssues.push({page: url, src, issue: 'missing alt attribute'});
    else if (!alt.trim()) altIssues.push({page: url, src, issue: 'empty alt'});
  }
  for (const match of text.matchAll(/<source\b[^>]*srcset="([^"]*)"/g)) {
    for (const candidate of decode(match[1]).split(',')) {
      const src = candidate.trim().split(/\s+/)[0];
      if (!src) continue;
      const key = src.startsWith('http') ? src : new URL(src, `${base}${url}`).href;
      if (!imageSet.has(key)) imageSet.set(key, new Set());
      imageSet.get(key).add(url);
    }
  }
}

// Link checks
const badLinks = [];
for (const [href, sources] of hrefSet) {
  if (/\.html(\?|$)/.test(href)) {
    const entry = {href, reason: '.html internal link'};
    badLinks.push(entry);
    fail(href, `.html internal link (from ${[...sources].slice(0, 3).join(', ')})`);
    continue;
  }
  if (/^\/en(\/|$|\?)/.test(href)) {
    badLinks.push({href, reason: '/en internal link'});
    fail(href, `/en internal link (from ${[...sources].slice(0, 3).join(', ')})`);
  }
  let current = `${base}${href}`;
  let status = 0;
  for (let hop = 0; hop < 5; hop += 1) {
    const response = await get(current);
    status = response.status;
    if (status >= 300 && status < 400 && response.location) {
      current = new URL(response.location, current).href;
      continue;
    }
    break;
  }
  if (status !== 200) {
    badLinks.push({href, reason: `status ${status}`, final: current});
    fail(href, `internal link status ${status} (from ${[...sources].slice(0, 3).join(', ')})`);
  }
}

// Image checks
const badImages = [];
for (const [src, sources] of imageSet) {
  let status = 0;
  let type = '';
  try {
    const response = await fetch(src, {redirect: 'follow'});
    status = response.status;
    type = response.headers.get('content-type') ?? '';
    await response.arrayBuffer();
  } catch (error) {
    status = -1;
    type = String(error.message);
  }
  if (status !== 200) {
    badImages.push({src, status, type, pages: [...sources].slice(0, 3)});
    fail(src, `image status ${status} (from ${[...sources].slice(0, 3).join(', ')})`);
  } else if (!type.startsWith('image/')) {
    badImages.push({src, status, type});
    fail(src, `image content-type ${type}`);
  }
}

const report = {
  base,
  generatedAt: new Date().toISOString(),
  pages: urls.length,
  internalLinks: internalLinks,
  uniqueInternalLinks: hrefSet.size,
  externalLinks,
  mailtoLinks,
  telLinks,
  images: imgTotal,
  uniqueImages: imageSet.size,
  altIssues,
  badLinks,
  badImages,
  failures,
};
fs.writeFileSync(path.join(outDir, 'links-assets.json'), JSON.stringify(report, null, 2));

const cdnImages = [...imageSet.keys()].filter((src) => src.includes('cdn.sanity.io'));
const localImages = [...imageSet.keys()].filter((src) => !src.startsWith('http'));

const md = [
  '# Links + assets audit',
  '',
  `Base: ${base}`,
  '',
  `- pages crawled: ${urls.length}`,
  `- internal links: ${internalLinks} occurrences, ${hrefSet.size} unique`,
  `- external links (not crawled): ${externalLinks}`,
  `- mailto: ${mailtoLinks}, tel: ${telLinks}`,
  `- images: ${imgTotal} tags, ${imageSet.size} unique URLs (${cdnImages.length} Sanity CDN, ${localImages.length} local)`,
  `- alt issues: ${altIssues.length}`,
  `- bad links: ${badLinks.length}`,
  `- bad images: ${badImages.length}`,
  '',
  '## Bad links',
  '',
  ...(badLinks.length ? badLinks.map((item) => `- ${item.href} — ${item.reason}`) : ['none']),
  '',
  '## Bad images',
  '',
  ...(badImages.length ? badImages.map((item) => `- ${item.src} — ${item.status} ${item.type}`) : ['none']),
  '',
  '## Alt text issues',
  '',
  ...(altIssues.length ? altIssues.map((item) => `- ${item.page} — ${item.issue} — ${item.src}`) : ['none']),
].join('\n');
fs.writeFileSync(path.join(outDir, 'links-assets.md'), `${md}\n`);

console.log(`pages=${urls.length} internal=${hrefSet.size} images=${imageSet.size} altIssues=${altIssues.length} badLinks=${badLinks.length} badImages=${badImages.length}`);
for (const item of failures.slice(0, 30)) console.log(`- ${item.url}: ${item.message}`);
process.exit(failures.length ? 1 : 0);
