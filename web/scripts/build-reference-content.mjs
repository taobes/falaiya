import fs from 'node:fs';
import path from 'node:path';
import {stripDisclaimers} from './lib/content-transform.mjs';

const webRoot = process.cwd();
const repoRoot = path.resolve(webRoot, '..');
const read = (file) => fs.readFileSync(path.join(repoRoot, file), 'utf8');

const config = JSON.parse(read('tools/site.config.json'));
const pages = JSON.parse(read('tools/pages.json'));

const locales = ['en', 'ru', 'ar'];
const homeFile = {en: 'website/index.html', ru: 'website/ru/index.html', ar: 'website/ar/index.html'};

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

function replaceLinks(html, locale) {
  const base = locale === 'en' ? '' : `/${locale}`;
  const home = base || '/';
  const fixed = {
    'index.html': home,
    '../index.html': home,
    'about.html': `${base}/about`,
    'products.html': `${base}/products`,
    'applications.html': `${base}/applications`,
    'quality.html': `${base}/quality`,
    'blog.html': `${base}/blog`,
    'contact.html': `${base}/contact`,
    'privacy.html': `${base}/privacy`,
    'ru/index.html': '/ru',
    'ar/index.html': '/ar',
    '../ru/index.html': '/ru',
    '../ar/index.html': '/ar',
  };

  return html.replace(/\b(href|src)="([^"]+)"/g, (match, attr, raw) => {
    let value = raw;
    if (value.startsWith('../assets/')) value = value.replace('../assets/', '/assets/');
    if (value.startsWith('assets/')) value = value.replace('assets/', '/assets/');
    if (value.startsWith('mailto:')) value = replaceBrand(value);
    if (value.startsWith('tel:') || value.startsWith('#') || value.startsWith('/') || /^https?:/.test(value)) {
      return `${attr}="${value}"`;
    }

    const [pathPart, query] = value.split('?');
    const suffix = query ? `?${query}` : '';
    if (fixed[pathPart]) return `${attr}="${fixed[pathPart]}${suffix}"`;

    let matchDynamic = pathPart.match(/^product-([a-z0-9-]+)\.html$/);
    if (matchDynamic) return `${attr}="${base}/products/${matchDynamic[1]}${suffix}"`;

    matchDynamic = pathPart.match(/^application-([a-z0-9-]+)\.html$/);
    if (matchDynamic) return `${attr}="${base}/applications/${matchDynamic[1]}${suffix}"`;

    matchDynamic = pathPart.match(/^blog-([a-z0-9-]+)\.html$/);
    if (matchDynamic) return `${attr}="${base}/blog/${matchDynamic[1]}${suffix}"`;

    return `${attr}="${value}"`;
  });
}

const socialCopy = {
  en: {follow: 'Follow Us', contact: 'Connect with Flaia', opens: 'opens in a new tab', pending: 'profile link coming soon'},
  ru: {follow: 'Социальные сети', contact: 'Связаться с Flaia', opens: 'откроется в новой вкладке', pending: 'ссылка на профиль будет добавлена'},
  ar: {follow: 'شبكات التواصل', contact: 'تواصل مع Flaia', opens: 'يفتح في علامة تبويب جديدة', pending: 'سيُضاف رابط الحساب لاحقاً'},
};

const carouselCopy = {
  en: {start: 'Start automatic slide rotation', pause: 'Pause automatic slide rotation'},
  ru: {start: 'Запустить автоматическую смену баннеров', pause: 'Приостановить автоматическую смену баннеров'},
  ar: {start: 'تشغيل تبديل الشرائح تلقائياً', pause: 'إيقاف تبديل الشرائح تلقائياً'},
};

const navBreakpoint = {en: 1001, ru: 1181, ar: 1181};
const addressLines = config.addressHtml.split(/<br\s*\/?>/i).map((line) => replaceBrand(line.replace(/<[^>]+>/g, '').trim()));

fs.mkdirSync(path.join(webRoot, 'messages'), {recursive: true});
fs.mkdirSync(path.join(webRoot, 'content/home'), {recursive: true});

for (const locale of locales) {
  const loc = config.locales[locale];
  const meta = pages.find((page) => page.locale === locale && page.path === (locale === 'en' ? 'index.html' : `${locale}/index.html`));
  const messages = {
    meta: {
      title: replaceBrand(meta.title),
      description: replaceBrand(meta.description),
    },
    utility: replaceBrand(loc.utility),
    emailLabel: replaceBrand(loc.emailLabel),
    skip: loc.skip,
    brand: 'Flaia',
    brandAria: replaceBrand(loc.brandAria),
    navAria: loc.navAria,
    menu: loc.menu,
    quote: loc.quote,
    nav: loc.nav,
    closing: loc.closing,
    footer: {
      ...loc.footer,
      about: replaceBrand(loc.footer.about),
      noscript: replaceBrand(loc.footer.noscript),
    },
    language: {
      summary: loc.summary,
      summaryAria: loc.summaryAria,
      labels: config.languageLabels,
    },
    contact: {
      email: replaceBrand(config.email),
      phones: config.phones,
      addressLines: addressLines.map(replaceBrand),
    },
    social: socialCopy[locale],
    carousel: carouselCopy[locale],
    navBreakpoint: navBreakpoint[locale],
    top: loc.footer.top,
    copyright: replaceBrand(config.copyright),
  };

  fs.writeFileSync(
    path.join(webRoot, 'messages', `${locale}.json`),
    `${JSON.stringify(messages, null, 2)}\n`,
  );

  const source = read(homeFile[locale]);
  const mainMatch = source.match(/<main id="main">([\s\S]*?)<\/main>/);
  if (!mainMatch) throw new Error(`main not found in ${homeFile[locale]}`);
  const transformed = replaceLinks(stripDisclaimers(replaceBrand(mainMatch[1]), 'home'), locale).trim();
  fs.writeFileSync(path.join(webRoot, 'content', 'home', `${locale}.html`), transformed);
  fs.writeFileSync(
    path.join(webRoot, 'content', 'home', `${locale}.ts`),
    `export const html = ${JSON.stringify(transformed)};\n`,
  );
}

fs.writeFileSync(
  path.join(webRoot, 'content', 'home', 'index.ts'),
  [
    "import {html as en} from './en';",
    "import {html as ru} from './ru';",
    "import {html as ar} from './ar';",
    '',
    'export const homeHtml = {en, ru, ar} as const;',
    'export type HomeLocale = keyof typeof homeHtml;',
    '',
  ].join('\n'),
);

console.log('Generated messages and homepage content for', locales.join(', '));
