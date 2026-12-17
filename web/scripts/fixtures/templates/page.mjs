import {parse} from 'node-html-parser';
import {
  attr,
  cls,
  elements,
  figureImage,
  hasClass,
  image,
  lines,
  portableFrom,
  root,
  slugOf,
  tableBlock,
  text,
} from '../dom.mjs';
import {catalogProducts, productBySlug} from '../catalog.mjs';

function header(node) {
  const scope = node?.parentNode ?? node;
  const crumbsEl = hasClass(node, 'breadcrumbs') ? node : scope?.querySelector?.('.breadcrumbs');
  const content = hasClass(node, 'page-intro') || hasClass(node, 'inner-banner')
    ? node
    : scope?.querySelector?.('.page-intro, .inner-banner');
  const crumbs = [];
  if (crumbsEl) {
    for (const child of crumbsEl.childNodes) {
      if (child.nodeType === 1 && child.tagName?.toLowerCase() === 'a') {
        crumbs.push({label: text(child), href: attr(child, 'href')});
      } else if (child.nodeType === 3) {
        const value = child.text.replace(/\s+/g, ' ').trim();
        if (value && value !== '/') crumbs.push({label: value});
      }
    }
  }
  const innerBanner = hasClass(content, 'inner-banner');
  return {
    _type: 'pageHeader',
    variant: innerBanner ? 'innerBanner' : 'intro',
    breadcrumbs: crumbs,
    heading: text(content?.querySelector('h1')),
    subheading: text(content?.querySelector('p')),
  };
}

function splitSection(nodes, matcher) {
  return nodes.find((node) => matcher(node));
}

function extractAbout(page) {
  const nodes = elements(root(page.html));
  const sections = [header(nodes[0])];

  const supply = nodes.find((node) => hasClass(node, 'supply-grid'));
  const figure = supply?.querySelector('figure');
  const copy = supply?.querySelector(':scope > div');
  const paragraphs = elements(copy).filter((el) => el.tagName?.toLowerCase() === 'p');
  sections.push({
    _type: 'splitImageText',
    variant: 'aboutSupply',
    imagePosition: 'left',
    image: figureImage(figure),
    heading: text(copy?.querySelector('h2')),
    leadParagraph: text(copy?.querySelector('p.body-large')),
    paragraphs: paragraphs.filter((el) => !hasClass(el, 'body-large')).map((el) => text(el)),
  });

  const gallery = nodes.find((node) => node.querySelector('.gallery-two'));
  sections.push({
    _type: 'gallery',
    variant: 'two',
    images: elements(gallery.querySelector('.gallery-two')).map((el) => figureImage(el)),
  });

  const note = nodes.find((node) => hasClass(node, 'pale-section'));
  const noteCol = note.querySelector('.content-grid > div');
  sections.push({
    _type: 'richText',
    variant: 'contentGrid',
    background: 'pale',
    heading: text(noteCol.querySelector('h2')),
    scopeNote: text(noteCol.querySelector('.scope-note')),
  });

  const points = nodes.find((node) => node.querySelector('.application-points'));
  sections.push({
    _type: 'applicationPoints',
    numbered: true,
    showHeading: true,
    heading: text(points.querySelector('h2')),
    items: elements(points.querySelector('.application-points')).map((article) => ({
      index: text(article.querySelector('span')),
      title: text(article.querySelector('h3')),
      description: text(article.querySelector('p')),
    })),
  });

  return {doc: {sections}, refs: {}};
}

function extractQuality(page) {
  const nodes = elements(root(page.html));
  const sections = [header(nodes[0])];

  const support = nodes.find((node) => hasClass(node, 'quality-support-visual'));
  const figure = support?.querySelector('figure');
  const copy = support?.querySelector(':scope > div');
  sections.push({
    _type: 'splitImageText',
    variant: 'qualitySupport',
    image: figureImage(figure),
    heading: text(copy?.querySelector('h2')),
    leadParagraph: text(copy?.querySelector('p')),
    scopeNote: text(copy?.querySelector('.scope-note')),
  });

  const documentLists = nodes.filter((node) => node.querySelector('.document-list') && !node.querySelector('.content-grid'));
  for (const node of documentLists) {
    const headingEl = node.querySelector('.section-heading');
    const subEl = headingEl?.querySelector('p');
    const list = node.querySelector('.document-list');
    const meta = {
      _type: 'documentList',
      background: hasClass(node, 'pale-section') ? 'pale' : undefined,
      heading: text(headingEl?.querySelector('h2')),
      ...(subEl ? {subheading: lines(subEl).join(' '), subheadingLines: lines(subEl)} : {}),
      items: elements(list).map((article) => ({
        index: text(article.querySelector('span')),
        title: text(article.querySelector('h3')),
        body: text(article.querySelector('p')),
        ctaLabel: text(article.querySelector('a')),
        ctaHref: attr(article.querySelector('a'), 'href'),
      })),
      note: text(node.querySelector('.download-note')),
    };
    sections.push(meta);
  }

  const gallery = nodes.find((node) => node.querySelector('.gallery-two'));
  sections.push({
    _type: 'gallery',
    variant: 'two',
    heading: text(gallery.querySelector('h2')),
    images: elements(gallery.querySelector('.gallery-two')).map((el) => figureImage(el)),
  });

  const packaging = nodes.find((node) => hasClass(node, 'pale-section') && node.querySelector('.content-grid table'));
  const col = packaging.querySelector('.content-grid > div');
  sections.push({
    _type: 'richText',
    variant: 'contentGrid',
    background: 'pale',
    heading: text(col.querySelector('h2')),
    table: tableBlock(col.querySelector('table'), attr(col.querySelector('.table-scroll'), 'aria-label')),
  });

  return {doc: {sections}, refs: {}};
}

function extractPrivacy(page) {
  const nodes = elements(root(page.html));
  const article = nodes.find((node) => node.tagName?.toLowerCase() === 'article');
  return {
    doc: {
      sections: [
        header(nodes[0]),
        {_type: 'richText', variant: 'editorial', flushTop: /padding-top:\s*0/.test(attr(article, 'style') ?? ''), body: portableFrom(article)},
      ],
    },
    refs: {},
  };
}

function extractApplications(page) {
  const nodes = elements(root(page.html));
  const grid = nodes.find((node) => node.querySelector('.application-grid'));
  return {
    doc: {
      sections: [
        header(nodes[0]),
        {
          _type: 'applicationGrid',
          items: elements(grid.querySelector('.application-grid')).map((card) => {
            const slot = card.querySelector('.application-image-slot');
            const placeholder = slot.querySelector('.scene-placeholder');
            return {
              href: attr(card, 'href'),
              appClass: cls(card).find((name) => name.startsWith('app-')),
              slotFile: attr(slot, 'data-image-slot'),
              slotAlt: attr(slot, 'data-alt'),
              slotAriaLabel: attr(placeholder, 'aria-label'),
              slotTitle: text(placeholder.querySelector('.scene-placeholder-title')),
              slotDescription: text(placeholder.querySelector('.scene-placeholder-description')),
              slotNote: text(placeholder.querySelector('.scene-placeholder-note')),
              title: text(card.querySelector('h3')),
              body: text(card.querySelector('.application-card-body p')),
              linkLabel: text(card.querySelector('.app-link')).replace('›', '').trim(),
            };
          }),
        },
      ],
    },
    refs: {},
  };
}

function afterStrong(p) {
  const html = p?.innerHTML ?? '';
  const index = html.indexOf('</strong>');
  return text(parse(index >= 0 ? html.slice(index + '</strong>'.length) : html));
}

function extractProducts(page, locale, pages) {
  const nodes = elements(root(page.html));
  const products = catalogProducts(pages);
  const details = nodes.find((node) => hasClass(node, 'catalog-layout'));
  const mobile = details.querySelector('.product-directory-mobile');
  const aside = details.querySelector('.range-sidebar');
  const directoryItems = elements(mobile.querySelector('.range-links')).map((a) => ({
    href: attr(a, 'href'),
    label: text(a).replace('›', '').trim(),
  }));
  const filters = details.querySelector('.filter-bar');
  const labels = elements(filters).filter((el) => el.tagName?.toLowerCase() === 'label');
  const appSelect = filters.querySelector('select');
  const options = elements(appSelect)
    .filter((option) => attr(option, 'value'))
    .map((option) => ({value: attr(option, 'value'), label: text(option)}));
  const sidebar = aside.querySelector('.sidebar-contact');
  const grid = {
    _type: 'productGrid',
    variant: 'catalog',
    heading: text(details.querySelector('.catalog-title h2')),
    resultCountLabel: text(details.querySelector('#result-count')),
    directory: {
      heading: text(aside.querySelector('h2')),
      mobileSummary: text(mobile.querySelector('summary')),
      ariaLabel: attr(mobile.querySelector('nav'), 'aria-label'),
      items: directoryItems,
    },
    filters: {
      searchLabel: text(labels[0]?.querySelector('span')),
      searchPlaceholder: attr(filters.querySelector('input'), 'placeholder'),
      applicationLabel: text(labels[1]?.querySelector('span')),
      allApplicationsLabel: text(appSelect?.querySelector('option[value=""]')),
      resetLabel: text(filters.querySelector('button')),
      options,
    },
    sidebar: {
      heading: text(sidebar.querySelector('h3')),
      body: text(sidebar.querySelector('p')),
      ctaLabel: text(sidebar.querySelector('a.button')),
      ctaHref: attr(sidebar.querySelector('a.button'), 'href'),
      email: text(sidebar.querySelector('a.sidebar-email')),
    },
    emptyTitle: text(details.querySelector('.empty h2')),
    emptyBody: text(details.querySelector('.empty p')),
    emptyCta: text(details.querySelector('.empty button')),
    viewLabel: text(details.querySelector('.catalog-product .text-link')),
    cardCtaLabel: text(details.querySelector('.catalog-product .button')),
    products,
  };
  return {doc: {sections: [header(nodes[0]), grid]}, refs: {products}};
}

export async function extract({key, locale, page, pages}) {
  switch (page.template) {
    case 'about':
      return extractAbout(page);
    case 'quality':
      return extractQuality(page);
    case 'privacy':
      return extractPrivacy(page);
    case 'applications':
      return extractApplications(page);
    case 'products':
      return extractProducts(page, locale, pages);
    default:
      throw new Error(`No page extractor for ${page.template}`);
  }
}
