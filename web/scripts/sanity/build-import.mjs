/**
 * Build the Sanity NDJSON import package from the checked-in fixtures.
 *
 * Output:
 *   sanity/import/documents.ndjson  (84 page documents + products/families/categories + site settings)
 *
 * Usage:
 *   node scripts/sanity/build-import.mjs
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {fileURLToPath} from 'node:url';
import {buildBundle, locales, pageList} from '../fixtures/index.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(__dirname, '../..');
const outDir = path.join(webRoot, 'sanity', 'import');
const outFile = path.join(outDir, 'documents.ndjson');

const documents = new Map();
const usedAssets = new Set();

function slugOf(value = '') {
  return String(value).split('?')[0].split('#')[0].split('/').filter(Boolean).pop() ?? '';
}

function fact(value) {
  return {_type: 'fact', value: String(value ?? '').slice(0, 80), status: 'verified'};
}

const assetByHash = new Map();

/**
 * Convert a public image path into a `_sanityAsset` upload. Byte-identical
 * files are collapsed onto the first file so the importer uploads each image
 * once (Sanity stores assets by content hash).
 */
function assetUrl(source) {
  const absolute = path.join(webRoot, 'public', source.replace(/^\//, ''));
  const hash = crypto.createHash('sha256').update(fs.readFileSync(absolute)).digest('hex');
  const canonical = assetByHash.get(hash) ?? absolute;
  if (!assetByHash.has(hash)) assetByHash.set(hash, absolute);
  usedAssets.add(canonical);
  return `image@${pathToFileURL(canonical).href}`;
}

/** Convert local fixture image refs into `_sanityAsset` uploads. */
function convertImages(node) {
  if (Array.isArray(node)) return node.map(convertImages);
  if (!node || typeof node !== 'object') return node;
  if (node._type === 'image' && node.asset?._ref?.startsWith('local:')) {
    const source = node.asset._ref.slice('local:'.length);
    const {asset, ...rest} = node;
    return {...convertImages(rest), _sanityAsset: assetUrl(source)};
  }
  const output = {};
  for (const [key, value] of Object.entries(node)) output[key] = convertImages(value);
  return output;
}

function reference(id) {
  return {_type: 'reference', _ref: id};
}

/**
 * Sanity document IDs only allow [A-Za-z0-9._-]. Russian and Arabic slugs and
 * category keys are not ASCII, so non-ASCII IDs get a short hash suffix to stay
 * readable and collision-free. ASCII input is returned unchanged, keeping
 * references stable.
 */
function idPart(value) {
  const raw = String(value ?? '');
  const ascii = raw
    .replace(/[^A-Za-z0-9._-]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '');
  if (ascii === raw && ascii) return ascii;
  const hash = crypto.createHash('sha1').update(raw).digest('hex').slice(0, 6);
  return `${ascii || 'x'}-${hash}`;
}

function productId(locale, slug) {
  return `product-${idPart(locale)}-${idPart(slug)}`;
}

function postId(locale, slug) {
  return `blogPost-${idPart(locale)}-${idPart(slug)}`;
}

function familyId(slug) {
  return `productFamily-${idPart(slug)}`;
}

/**
 * Product grids keep the page's own display copy next to the relation.
 *
 * The reference site labels the same family differently per template (home
 * caption "GMS · Supplied catalogue photograph", application card "Catalogue
 * reference", related card "Sugar Esters"). Importing a bare reference forced
 * every card to read the shared catalog copy, so captions, alts and card titles
 * drifted from the reference page. Each item now carries its verbatim display
 * fields (D05) and still points at the product document for relations.
 */
function productCardItem(item, locale) {
  const slug = item?.slug?.current ?? slugOf(item?.href ?? '');
  const {_id, _type, ...display} = item ?? {};
  return {
    ...display,
    _type: 'productCard',
    ...(slug ? {product: reference(productId(locale, slug))} : {}),
  };
}

function convertSection(section, locale) {
  const output = {...section};

  if (output._type === 'productGrid' || output._type === 'relatedProducts') {
    if (Array.isArray(output.products) && output.products.length) {
      output.products = output.products.map((product) => productCardItem(product, locale));
    }
  }

  if (output._type === 'blogTeaser' && Array.isArray(output.posts)) {
    output.posts = output.posts
      .map((post) => post?.slug?.current)
      .filter(Boolean)
      .map((slug) => reference(postId(locale, slug)));
  }

  if (output._type === 'familyMenu' && Array.isArray(output.items)) {
    output.items = output.items.map((item) => {
      const slug = slugOf(item.href ?? item.children?.[0]?.href);
      return {
        ...item,
        ...(slug ? {familyRef: reference(familyId(slug))} : {}),
        ...(Array.isArray(item.children)
          ? {
              children: item.children.map((child) => {
                const childSlug = slugOf(child.href);
                return {
                  ...child,
                  ...(childSlug ? {familyRef: reference(familyId(childSlug))} : {}),
                };
              }),
            }
          : {}),
      };
    });
  }

  return convertImages(output);
}

function ensureKeys(node, prefix = 'k') {
  if (Array.isArray(node)) {
    return node.map((item, index) => {
      const value = ensureKeys(item, `${prefix}-${index}`);
      if (value && typeof value === 'object' && !Array.isArray(value)) {
        return {_key: `${prefix}-${index}`, ...value};
      }
      return value;
    });
  }
  if (!node || typeof node !== 'object') return node;
  const output = {};
  for (const [key, value] of Object.entries(node)) output[key] = ensureKeys(value, `${prefix}-${key}`);
  return output;
}

function seo(title, description) {
  return {
    _type: 'seo',
    metaTitle: String(title ?? '').slice(0, 60),
    metaDescription: String(description ?? '').slice(0, 160),
    noIndex: false,
  };
}

function add(document) {
  documents.set(document._id, document);
}

function pageBody(bundle, locale, key) {
  const doc = bundle.doc;
  const slug = doc.slug?.current ?? (key === 'home' ? '' : key);
  const title = doc.title?.trim() || (key === 'home' ? 'Home' : key);
  const description =
    doc.seo?.metaDescription?.trim() ||
    doc.excerpt?.trim() ||
    `${title} — Flaia food emulsifiers and application support.`;
  const base = {
    _id: `page-${idPart(locale)}-${idPart(key)}`,
    _type: 'page',
    language: locale,
    translationKey: key,
    pageType: doc.pageType,
    title,
    ...(key === 'home' ? {} : {slug: {_type: 'slug', current: slug}}),
    sections: (doc.sections ?? []).map((section) => convertSection(section, locale)),
    seo: seo(title, description),
    copyParity: 'verbatim',
    translationStatus: 'as-is',
  };
  return base;
}

function productCategoryBody(bundle, locale, key) {
  const doc = bundle.doc;
  const slug = doc.slug?.current ?? key.replace(/^product-/, '');
  const familyKeys = new Set();
  for (const section of doc.sections ?? []) {
    if (section._type !== 'familyMenu') continue;
    for (const item of section.items ?? []) {
      const familySlug = slugOf(item.href ?? item.children?.[0]?.href);
      if (familySlug) familyKeys.add(familySlug);
    }
  }
  return {
    _id: `productCategory-${idPart(locale)}-${idPart(key)}`,
    _type: 'productCategory',
    language: locale,
    categoryKey: slug,
    title: doc.title || slug,
    slug: {_type: 'slug', current: slug},
    breadcrumbs: doc.breadcrumbs ?? [],
    familyKeys: [...familyKeys],
    gradeOrder: [],
    sections: (doc.sections ?? []).map((section) => convertSection(section, locale)),
    seo: seo(doc.title || slug, `${doc.title || slug} — product data, applications and documents from Flaia.`),
    copyParity: 'verbatim',
    translationStatus: 'as-is',
  };
}

function blogPostBody(bundle, locale, key) {
  const doc = bundle.doc;
  const slug = doc.slug?.current ?? key.replace(/^blog-/, '');
  const articleSidebar = doc.articleSidebar
    ? {
        ...doc.articleSidebar,
        relatedProducts: (doc.articleSidebar.relatedProducts ?? [])
          .map((product) => {
            const productSlug = product?.slug?.current ?? slugOf(product?.href ?? '');
            if (!productSlug) return undefined;
            return {
              _type: 'productCard',
              family: reference(familyId(productSlug)),
              title: product.title,
              fullLabel: product.fullLabel,
              identityTag: product.identityTag,
              href: product.href,
            };
          })
          .filter(Boolean),
        moreArticles: (doc.articleSidebar.moreArticles ?? [])
          .map((value) =>
            typeof value === 'string'
              ? slugOf(value.replace(/^blogPost\./, ''))
              : value?.slug?.current,
          )
          .filter(Boolean)
          .map((postSlug) => reference(postId(locale, postSlug))),
      }
    : undefined;
  return {
    _id: postId(locale, slug),
    _type: 'blogPost',
    language: locale,
    postKey: slug,
    title: doc.title || slug,
    slug: {_type: 'slug', current: slug},
    excerpt: doc.excerpt ?? '',
    breadcrumbs: doc.breadcrumbs ?? [],
    body: convertImages(doc.body ?? []),
    // D05: dates come straight from the reference markup (datetime attribute),
    // never from a hand-written table. The listing order is publishedAt desc,
    // which reproduces the reference /blog order exactly.
    publishedAt: doc.publishedAt,
    dateLabel: doc.dateLabel,
    categoryKey: doc.categoryKey,
    articleContents: doc.articleContents,
    articleSidebar,
    articleNext: doc.articleNext,
    seo: seo(doc.title || slug, doc.excerpt ?? `${doc.title || slug} — Flaia insights.`),
    translationStatus: 'as-is',
  };
}

function productDocuments(locale, products) {
  return products.map((product) => {
    const slug = product.slug.current;
    const title = product.title;
    const fullLabel = product.fullLabel || product.catalog?.fullLabel || title;
    return {
      _id: productId(locale, slug),
      _type: 'product',
      language: locale,
      family: reference(familyId(slug)),
      title,
      slug: {_type: 'slug', current: slug},
      // Per-language card label; the reference translates it on each catalog
      // page ("Grade-specific" / "حسب الصنف"), so it cannot come from the
      // language-neutral family.
      identityTag: product.identityTag,
      // Catalog filter keys (`data-apps`); the family document has no
      // applicationUses, so they are stored per language with the product.
      applicationKeys: product.applicationKeys ?? [],
      shortDescription: (fullLabel.length >= 20 ? fullLabel : `${fullLabel} — Flaia food emulsifier`).slice(0, 200),
      catalog: {
        ...product.catalog,
        fullLabel,
        formLabel: product.catalog?.formLabel,
        applicationsLabel: product.catalog?.applicationsLabel,
      },
      applications: String(product.applicationText ?? '')
        .split(' · ')
        .map((item) => item.trim())
        .filter(Boolean),
      mediaAlt: [{mediaIndex: 0, alt: product.image?.alt || title}],
      seo: seo(title, `${fullLabel} — applications, specifications and documents from Flaia.`),
      translationStatus: 'as-is',
    };
  });
}

function familyDocuments(locale, products) {
  return products.map((product) => {
    const slug = product.slug.current;
    const title = product.title;
    const fullLabel = product.fullLabel || product.catalog?.fullLabel || title;
    return {
      _id: familyId(slug),
      _type: 'productFamily',
      familyKey: slug,
      categoryKey: 'food-emulsifiers',
      model: fact(product.identityTag || title),
      identityTag: fact(product.identityTag || title),
      media: convertImages([product.image]).filter(Boolean),
      specs: [
        {specKey: 'physicalForm', value: fact(product.form || 'See specification')},
        {specKey: 'label', value: fact(fullLabel)},
        {specKey: 'focus', value: fact(product.focus || 'Application-specific selection')},
      ],
      lifecycle: 'active',
      dataStatus: 'verified',
    };
  });
}

function siteSettingsDocument() {
  const brand = {en: 'Flaia', ru: 'Flaia', ar: 'Flaia'};
  return {
    _id: 'siteSettings',
    _type: 'siteSettings',
    brandName: brand,
    // D19: header/footer use the supplied FALAIYA lockup; favicon is the
    // cropped left mark. Page copy still reads Flaia (known brand mismatch).
    logo: {_sanityAsset: assetUrl('/assets/falaiya-logo.webp')},
    favicon: {_sanityAsset: assetUrl('/assets/favicon-512.png')},
    legalName: 'Hainan Flaia Industry Co., Ltd.',
    email: 'sales@flaiafood.com',
    phone: '+86 898 6868 6868',
    address: {
      en: 'Hainan Flaia Industry Co., Ltd., Haikou, Hainan, China',
      ru: 'Hainan Flaia Industry Co., Ltd., Хайкоу, Хайнань, Китай',
      ar: 'Hainan Flaia Industry Co., Ltd.، هايكو، هاينان، الصين',
    },
    inquiryRecipients: ['sales@flaiafood.com'],
    autoReplySubject: brand,
    autoReplyBody: {
      en: 'Thank you for your enquiry. Our team will reply within one business day.',
      ru: 'Спасибо за запрос. Наша команда ответит в течение одного рабочего дня.',
      ar: 'شكرًا لاستفسارك. سيرد فريقنا خلال يوم عمل واحد.',
    },
    navItems: [
      {_key: 'nav-products', label: {en: 'Products', ru: 'Продукция', ar: 'المنتجات'}, href: '/products'},
      {_key: 'nav-applications', label: {en: 'Applications', ru: 'Применение', ar: 'التطبيقات'}, href: '/applications'},
      {_key: 'nav-about', label: {en: 'About', ru: 'О компании', ar: 'من نحن'}, href: '/about'},
      {_key: 'nav-contact', label: {en: 'Contact', ru: 'Контакты', ar: 'اتصل بنا'}, href: '/contact'},
    ],
    headerCta: {label: {en: 'Request a quote', ru: 'Запросить цену', ar: 'اطلب عرض سعر'}, href: '/contact'},
    footerColumns: [
      {
        _key: 'footer-products',
        title: {en: 'Products', ru: 'Продукция', ar: 'المنتجات'},
        links: [{_key: 'footer-products-all', label: {en: 'Product range', ru: 'Ассортимент', ar: 'مجموعة المنتجات'}, href: '/products'}],
      },
      {
        _key: 'footer-company',
        title: {en: 'Company', ru: 'Компания', ar: 'الشركة'},
        links: [{_key: 'footer-about', label: {en: 'About Flaia', ru: 'О Flaia', ar: 'عن Flaia'}, href: '/about'}],
      },
    ],
    legalLinks: [{_key: 'privacy', label: {en: 'Privacy', ru: 'Конфиденциальность', ar: 'الخصوصية'}, href: '/privacy'}],
    defaultSeo: seo('Flaia Food Ingredients', 'Food emulsifiers and application support from Hainan Flaia Industry Co., Ltd.'),
    siteStartYear: 2026,
  };
}

async function main() {
  const categories = new Map();

  for (const locale of locales) {
    const catalog = (await buildBundle('products', locale)).refs.products;
    for (const document of productDocuments(locale, catalog)) add(document);
    if (locale === 'en') {
      for (const document of familyDocuments(locale, catalog)) add(document);
    }

    for (const page of pageList(locale)) {
      const bundle = await buildBundle(page.key, locale);
      const doc = bundle.doc;
      if (doc._type === 'productCategory') {
        add(productCategoryBody(bundle, locale, page.key));
      } else if (doc._type === 'blogPost') {
        add(blogPostBody(bundle, locale, page.key));
      } else {
        add(pageBody(bundle, locale, page.key));
      }

      if (page.key === 'blog') {
        const categoriesSection = (doc.sections ?? []).find((section) => section._type === 'blogCategories');
        for (const item of categoriesSection?.items ?? []) {
          if (!item.categoryKey || item.categoryKey === 'all') continue;
          const categoryId = `blogCategory-${idPart(locale)}-${idPart(item.categoryKey)}`;
          categories.set(categoryId, {
            _id: categoryId,
            _type: 'blogCategory',
            language: locale,
            categoryKey: item.categoryKey,
            title: item.label,
            slug: {_type: 'slug', current: item.categoryKey},
          });
        }
      }
    }
  }

  for (const document of categories.values()) add(document);
  add(siteSettingsDocument());

  const output = [...documents.values()].map((document) => JSON.stringify(ensureKeys(document)));
  fs.mkdirSync(outDir, {recursive: true});
  fs.writeFileSync(outFile, `${output.join('\n')}\n`);

  const counts = {};
  for (const document of documents.values()) counts[document._type] = (counts[document._type] ?? 0) + 1;
  console.log(`wrote ${output.length} documents to ${outFile}`);
  console.log(JSON.stringify(counts, null, 2));
  console.log(`image assets referenced: ${usedAssets.size}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
