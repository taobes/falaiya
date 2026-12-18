import path from 'node:path';

export const SITE_ORIGIN = 'https://www.flaiafood.com';

const STATIC_ROUTES = {
  'index.html': '/',
  'about.html': '/about',
  'products.html': '/products',
  'applications.html': '/applications',
  'quality.html': '/quality',
  'blog.html': '/blog',
  'contact.html': '/contact',
  'enquiry.html': '/contact',
  'privacy.html': '/privacy',
};

export function replaceBrand(value) {
  return String(value)
    .replace(/Hainan Falaiya Trading Co\.,? Ltd\./g, 'Hainan Flaia Industry Co., Ltd.')
    .replace(/Hainan Falaiya Industry Co\.,? Ltd\./g, 'Hainan Flaia Industry Co., Ltd.')
    .replace(/法莱雅\s*FALAIYA/g, 'Flaia')
    .replace(/法莱雅/g, 'Flaia')
    .replace(/FALAIYA/g, 'Flaia')
    .replace(/Falaiya/g, 'Flaia')
    .replace(/falaiya\.com/g, 'flaiafood.com');
}

export function decodeEntities(value) {
  return String(value)
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ');
}

export function localePath(locale, route) {
  if (locale === 'en') return route || '/';
  return route === '/' ? `/${locale}` : `/${locale}${route}`;
}

export function routeFromRefPath(refPath) {
  let value = String(refPath).replace(/^\.?\//, '');
  if (value.startsWith('ru/')) value = value.slice(3);
  else if (value.startsWith('ar/')) value = value.slice(3);
  if (STATIC_ROUTES[value]) return STATIC_ROUTES[value];
  let match = value.match(/^product-([a-z0-9-]+)\.html$/);
  if (match) return `/products/${match[1]}`;
  match = value.match(/^application-([a-z0-9-]+)\.html$/);
  if (match) return `/applications/${match[1]}`;
  match = value.match(/^blog-([a-z0-9-]+)\.html$/);
  if (match) return `/blog/${match[1]}`;
  return null;
}

export function routeKeyFromRefPath(refPath) {
  let value = String(refPath).replace(/^\.?\//, '');
  if (value.startsWith('ru/')) value = value.slice(3);
  else if (value.startsWith('ar/')) value = value.slice(3);
  return value.replace(/\.html$/, '');
}

function splitLocale(value) {
  if (value.startsWith('ru/')) return ['ru', value.slice(3)];
  if (value.startsWith('ar/')) return ['ar', value.slice(3)];
  return ['en', value];
}

function rewriteOwnUrl(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    return value;
  }
  if (!url.hostname.endsWith('falaiya.com')) return value;
  const cleanPath = url.pathname.replace(/\/+$/, '') || '/';
  const route = routeFromRefPath(cleanPath);
  if (route === null) return `${SITE_ORIGIN}${cleanPath}${url.search}${url.hash}`;
  const [locale] = splitLocale(cleanPath.replace(/^\//, ''));
  return `${SITE_ORIGIN}${localePath(locale, route)}${url.search}${url.hash}`;
}

export function rewriteUrl(value, locale, refPath) {
  const raw = String(value);
  if (!raw) return raw;
  if (raw.startsWith('#') || raw.startsWith('mailto:') || raw.startsWith('tel:')) return replaceBrand(raw);
  if (/^https?:/i.test(raw)) return rewriteOwnUrl(raw);

  const match = raw.match(/^([^?#]*)(\?[^#]*)?(#.*)?$/);
  if (!match) return raw;
  let pathname = match[1];
  const query = match[2] || '';
  const hash = match[3] || '';
  if (!pathname) return raw;

  if (pathname.startsWith('/')) {
    if (pathname.startsWith('/assets/')) return `${pathname}${query}${hash}`;
    return `${pathname}${query}${hash}`;
  }

  const currentDir = locale === 'en' ? '' : `${locale}/`;
  const virtual = path.posix.normalize(path.posix.join(currentDir, pathname));
  if (virtual.startsWith('assets/') || virtual.startsWith('../assets/')) {
    return `/assets/${path.posix.basename(virtual)}${query}${hash}`;
  }
  const [targetLocale, file] = splitLocale(virtual);
  const route = routeFromRefPath(file);
  if (route === null) return raw;
  return `${localePath(targetLocale, route)}${query}${hash}`;
}

export function rewriteUrls(html, locale, refPath) {
  return html.replace(/\b(href|src|action)="([^"]*)"/g, (full, attr, value) => {
    return `${attr}="${rewriteUrl(value, locale, refPath)}"`;
  });
}

function removeElements(html, className) {
  const pattern = new RegExp(
    `<(p|span|div)([^>]*class="[^"]*\\b${className}\\b[^"]*"[^>]*)>[\\s\\S]*?<\\/\\1>`,
    'g',
  );
  return html.replace(pattern, '');
}

const DISCLAIMER_REPLACEMENTS = [
  // English product / quality tables and captions
  ['Indicative packaging', 'Packaging'],
  ['Indicative shelf life', 'Shelf life'],
  ['Indicative dry product pack:', 'Dry product pack:'],
  ['Indicative evaluation sample:', 'Evaluation sample:'],
  ['Indicative preparation:', 'Preparation:'],
  ['Indicative starting point:', 'Starting point:'],
  [', subject to product and storage confirmation.', '.'],
  [' subject to product and storage confirmation.', ''],
  ['Availability, charges and freight are quoted individually.', ''],
  ['Actual pack confirmed in quotation.', ''],
  ['Availability and all terms confirmed in quotation.', ''],
  [' Confirm temperature requirements for the specific grade.', ''],
  ['; identity and appearance are subject to grade confirmation', ''],
  [' · Grade appearance varies', ''],
  ['; container type and net weight to be confirmed in the quotation.', '.'],
  [' Confirm the physical form and exact grade in the quotation.', ''],
  ['Availability and scope are confirmed individually.', ''],
  [' Available form and composition must be confirmed for the actual product.', ''],
  ['Catalogue reference · Confirm identity and appearance', 'Catalogue image'],
  ['Supplied catalogue photograph · Grade appearance may vary', 'Supplied catalogue photograph'],
  ['Supplied sample photograph · Grade appearance may vary', 'Supplied sample photograph'],

  // Russian product / quality tables and captions
  ['Ориентировочная упаковка', 'Упаковка'],
  ['Ориентировочный срок годности', 'Срок годности'],
  ['Ориентировочный образец для оценки:', 'Образец для оценки:'],
  ['Ориентировочная подготовка:', 'Подготовка:'],
  ['Ориентир: 500 кг на марку.', '500 кг на марку.'],
  ['Ориентир для сухого продукта:', 'Для сухого продукта:'],
  [', при подтверждении продукта и условий хранения.', '.'],
  ['Наличие, стоимость и доставка рассчитываются отдельно.', ''],
  ['Фактическая тара, требования к вязкости и технические пределы требуют подтверждения.', ''],
  ['Фактическую тару и спецификацию необходимо подтвердить.', ''],
  ['Фактическая тара подтверждается в предложении.', ''],
  ['Подтвердите физическую форму и точную марку в предложении.', ''],
  ['; тип тары и масса нетто подтверждаются в предложении.', '.'],
  [': тип тары и масса нетто подтверждаются в предложении.', '.'],
  [' · Внешний вид зависит от марки', ''],
  [': идентичность и внешний вид сверяются с маркой', ''],
  [' Уточните температурные требования конкретной марки.', ''],
  ['Доступность и все условия подтверждаются в предложении.', ''],
  ['Наличие и область действия подтверждаются отдельно.', ''],
  [' Наличие формы и состав необходимо подтвердить для фактического продукта.', ''],
  ['Справочные сведения об упаковке и хранении', 'Сведения об упаковке и хранении'],
  ['Каталожное изображение · Подтвердите идентичность и внешний вид', 'Каталожное изображение'],
  ['Предоставленная фотография · Внешний вид зависит от марки', 'Предоставленная фотография'],

  // Arabic product / quality tables and captions
  ['عبوة استرشادية للمنتج الجاف:', 'عبوة المنتج الجاف:'],
  ['عبوة استرشادية', 'العبوة'],
  ['مدة صلاحية استرشادية', 'مدة الصلاحية'],
  ['نقطة بداية استرشادية:', 'نقطة البداية:'],
  ['عينة تقييم استرشادية:', 'عينة التقييم:'],
  ['تحضير استرشادي:', 'التحضير:'],
  ['يُحدد التوفر والتكلفة والشحن لكل طلب.', ''],
  ['تُؤكد العبوة الفعلية في العرض.', ''],
  ['عبوة للصنف السائل؛ يُؤكد نوع الحاوية والوزن الصافي في عرض السعر.', 'عبوة للصنف السائل.'],
  ['أكد متطلبات درجة الحرارة الخاصة بالصنف.', ''],
  [', رهناً بتأكيد المنتج وظروف التخزين.', '.'],
  ['، رهناً بتأكيد المنتج وظروف التخزين.', '.'],
  ['أكد الشكل الفيزيائي والصنف الدقيق في عرض السعر.', ''],
  ['يُؤكد نوع الحاوية والوزن الصافي في عرض السعر.', ''],
  [' · قد يختلف المظهر حسب الصنف', ''],
  [' · يختلف المظهر حسب الصنف', ''],
  ['؛ تُؤكد الهوية والمظهر وفق الصنف', ''],
  ['يُؤكد التوفر وجميع الشروط في عرض السعر.', ''],
  ['يُؤكد التوفر والنطاق لكل طلب.', ''],
  [' يجب تأكيد الشكل المتاح والتركيب للمنتج الفعلي.', ''],
  ['مرجع التعبئة والتخزين', 'التعبئة والتخزين'],
  ['صورة مرجعية · أكد الهوية والمظهر', 'صورة من الكتالوج'],
  ['صورة متاحة · قد يختلف المظهر حسب الصنف', 'صورة متاحة'],
];

export function stripDisclaimers(html, template) {
  let output = html;
  if (template === 'product') {
    output = removeElements(output, 'product-grade-note');
    output = removeElements(output, 'small-note');
    output = removeElements(output, 'scope-note');
    output = removeElements(output, 'catalog-image-note');
  } else if (template === 'products') {
    output = removeElements(output, 'small-note');
  } else if (template === 'application') {
    output = removeElements(output, 'small-note');
  } else if (template === 'quality') {
    output = removeElements(output, 'small-note');
  } else if (template === 'blog' || template === 'blogPost') {
    output = removeElements(output, 'small-note');
  }

  for (const [from, to] of DISCLAIMER_REPLACEMENTS) {
    output = output.split(from).join(to);
  }
  return output;
}

const CONTACT_ENQUIRY_COPY = [
  'This form prepares an enquiry email.',
  'Форма готовит письмо на вашем устройстве.',
  'تُعد هذه الاستمارة مسودة رسالة على جهازك.',
];

// D14: the reference contact page drafts a mailto enquiry in the browser.
// This phase keeps only the visual form structure, so the mailto scaffold is removed.
export function stripContactEnquiry(html) {
  let output = html.replace(/<noscript>[\s\S]*?<\/noscript>/g, '');
  output = output.replace(/<section id="enquiry-result"[\s\S]*?<\/section>/g, '');
  output = output.replace(/<p class="form-note">[\s\S]*?<\/p>/g, (block) =>
    CONTACT_ENQUIRY_COPY.some((copy) => block.includes(copy)) ? '' : block,
  );
  return output;
}

const REQUEST_VALUES = ['quotation', 'documents', 'sample', 'guidance'];

const HONEYPOT = `
              <div class="full" aria-hidden="true" style="position:absolute;width:1px;height:1px;margin:-1px;padding:0;border:0;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap">
                <label>Website<input name="website" tabindex="-1" autocomplete="off" maxlength="200"></label>
              </div>`;

const STATUS = `
              <div class="full">
                <div id="enquiry-status" class="form-feedback" role="status" aria-live="polite" hidden></div>
              </div>`;

// D14: wire the reference form to the JSON API without changing its visual DOM.
export function prepareContactForm(html) {
  let output = html.replace(
    /(<form id="enquiry-form"[^>]*action=")[^"]*(")/,
    '$1/api/enquiry$2',
  );
  output = output.replace(
    /(<select name="request">)([\s\S]*?)(<\/select>)/,
    (match, open, inner, close) => {
      let index = 0;
      const withValues = inner.replace(/<option(?:\s+value="[^"]*")?\s*>/g, () => {
        const value = REQUEST_VALUES[index] ?? '';
        index += 1;
        return `<option value="${value}">`;
      });
      return open + withValues + close;
    },
  );
  output = output.replace('</form>', `${HONEYPOT}${STATUS}\n          </form>`);
  return output;
}

const PRIVACY_COPY = {
  en: {
    oldBody:
      'The enquiry form prepares an email draft inside your browser. Form entries are not sent to a website server, stored in local storage or placed in an analytics service by this page. If you open the mail link and send the draft, the information is processed by your email provider and the recipient’s email service.',
    newBody:
      'The enquiry form sends your entries to this website’s server, which validates them and forwards the enquiry to our sales team by email. The site does not set cookies, store enquiry entries in your browser or send them to an analytics service. Delivery is handled by our email service provider.',
    oldShare: 'may be included in the prepared email',
    newShare: 'is submitted with the enquiry',
    note: 'This notice describes the current enquiry flow and is pending legal review.',
  },
  ru: {
    oldBody:
      'Форма готовит черновик письма в браузере. Страница не отправляет введённые сведения на сервер сайта, не сохраняет их в локальном хранилище и не передаёт аналитической службе. Если вы откроете почтовую ссылку и отправите черновик, данные будут обработаны вашим почтовым провайдером и почтовой службой получателя.',
    newBody:
      'Форма отправляет введённые сведения на сервер сайта, где они проверяются и пересылаются нашей коммерческой команде по электронной почте. Сайт не устанавливает файлы cookie, не сохраняет данные запроса в браузере и не передаёт их аналитическим службам. Доставку выполняет поставщик услуг электронной почты.',
    oldShare: 'В черновик могут попасть',
    newShare: 'В запрос могут попасть',
    note: 'Уведомление описывает текущий порядок обработки запросов и ожидает юридической проверки.',
  },
  ar: {
    oldBody:
      'تُعد الاستمارة مسودة بريد داخل متصفحك. لا ترسل الصفحة البيانات إلى خادم الموقع ولا تحفظها في التخزين المحلي أو تمررها إلى خدمة تحليلات. إذا فتحت رابط البريد وأرسلت المسودة، فسيعالج المعلومات مزود بريدك وخدمة بريد المستلم.',
    newBody:
      'ترسل الاستمارة بياناتك إلى خادم الموقع، حيث تُراجع وتُحال إلى فريق المبيعات عبر البريد الإلكتروني. لا يستخدم الموقع ملفات تعريف الارتباط ولا يحفظ بيانات الاستفسار في المتصفح ولا يمررها إلى خدمة تحليلات. يتولى مزود خدمة البريد الإلكتروني التسليم.',
    oldShare: 'قد تتضمن المسودة',
    newShare: 'قد يتضمن الطلب',
    note: 'يصف هذا الإشعار آلية معالجة الاستفسارات الحالية وهو قيد المراجعة القانونية.',
  },
};

// D14: the reference privacy notice still describes a browser mailto draft.
export function updatePrivacyFacts(html, locale) {
  const copy = PRIVACY_COPY[locale] ?? PRIVACY_COPY.en;
  let output = html.split(copy.oldBody).join(copy.newBody);
  output = output.split(copy.oldShare).join(copy.newShare);
  output = output.replace('</article>', `  <p class="small-note">${copy.note}</p>\n      </article>`);
  return output;
}

export function extractMain(html, refPath) {
  const match = html.match(/<main id="main">([\s\S]*?)<\/main>/);
  if (!match) throw new Error(`Missing <main id="main"> in ${refPath}`);
  return match[1];
}

export function extractBodyClass(html, refPath) {
  const match = html.match(/<body class="([^"]*)"/);
  if (!match) throw new Error(`Missing body class in ${refPath}`);
  return match[1];
}

export function extractJsonLd(html) {
  const blocks = [];
  for (const match of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    blocks.push(JSON.parse(match[1]));
  }
  return blocks;
}

function transformJsonLdValue(value) {
  if (Array.isArray(value)) return value.map(transformJsonLdValue);
  if (value && typeof value === 'object') {
    const output = {};
    for (const [key, child] of Object.entries(value)) {
      if (key === 'logo' || key === 'sameAs') continue;
      output[key] = transformJsonLdValue(child);
    }
    return output;
  }
  if (typeof value === 'string') {
    if (/^https?:\/\//i.test(value)) return replaceBrand(rewriteOwnUrl(value));
    return replaceBrand(value);
  }
  return value;
}

export function transformJsonLd(blocks) {
  return blocks.map((block) => transformJsonLdValue(block));
}

export function templateForRefPath(refPath) {
  const file = refPath.replace(/^(ru|ar)\//, '');
  if (file === 'about.html') return 'about';
  if (file === 'products.html') return 'products';
  if (/^product-[a-z0-9-]+\.html$/.test(file)) return 'product';
  if (file === 'applications.html') return 'applications';
  if (/^application-[a-z0-9-]+\.html$/.test(file)) return 'application';
  if (file === 'quality.html') return 'quality';
  if (file === 'blog.html') return 'blog';
  if (/^blog-[a-z0-9-]+\.html$/.test(file)) return 'blogPost';
  if (file === 'contact.html') return 'contact';
  if (file === 'privacy.html') return 'privacy';
  if (file === '404.html') return 'notFound';
  return null;
}

export function countH1(html) {
  return (html.match(/<h1[\s>]/g) || []).length;
}
