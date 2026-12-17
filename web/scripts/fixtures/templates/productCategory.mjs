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
import {catalogProducts} from '../catalog.mjs';

function crumbsOf(scope) {
  const items = [];
  for (const node of scope.childNodes) {
    if (node.nodeType === 1 && node.tagName?.toLowerCase() === 'a') {
      items.push({label: text(node), href: attr(node, 'href')});
    } else if (node.nodeType === 3) {
      const value = node.text.replace(/\s+/g, ' ').trim();
      if (value && value !== '/') items.push({label: value});
    }
  }
  return items;
}

function ownTitle(h1) {
  return h1.childNodes
    .filter((node) => node.nodeType === 3)
    .map((node) => node.text)
    .join('')
    .replace(/\s+/g, ' ')
    .trim();
}

function factsOf(dl) {
  return elements(dl).map((row) => {
    const dd = row.querySelector('dd');
    const links = elements(dd)
      .filter((el) => el.tagName?.toLowerCase() === 'a')
      .map((a) => ({label: text(a), href: attr(a, 'href')}));
    return {
      label: text(row.querySelector('dt')),
      ...(links.length ? {links} : {value: text(dd)}),
    };
  });
}

export async function extract({key, page, pages}) {
  const nodes = elements(root(page.html));
  const crumbs = nodes.find((node) => hasClass(node, 'breadcrumbs'));
  const layout = nodes.find((node) => hasClass(node, 'product-layout'));
  const aside = layout.querySelector('.range-sidebar');
  const mobile = layout.querySelector('.product-directory-mobile');
  const nav = aside.querySelector('nav.product-family-menu');
  const activeKey = key.replace(/^product-/, '');

  const items = elements(nav).map((node) => {
    if (hasClass(node, 'product-family-direct')) {
      return {
        display: 'direct',
        labelOverride: text(node.querySelector('span')),
        href: attr(node, 'href'),
        title: attr(node, 'title'),
        ariaLabel: attr(node, 'aria-label'),
      };
    }
    return {
      labelOverride: text(node.querySelector('.product-family-label')),
      countAriaLabel: attr(node.querySelector('.product-family-count'), 'aria-label'),
      familyKey: attr(node, 'data-product-family'),
      open: node.hasAttribute('open'),
      children: elements(node.querySelector('.product-family-links')).map((a) => ({
        labelOverride: text(a).replace('›', '').trim(),
        href: attr(a, 'href'),
      })),
    };
  });
  const familyMenu = {
    _type: 'familyMenu',
    heading: text(aside.querySelector('h2')),
    ariaLabel: attr(nav, 'aria-label'),
    summaryLabel: text(mobile.querySelector('summary')),
    activeKey,
    items,
  };
  const contactButton = aside.querySelector('.sidebar-contact-compact a.button');
  const sidebarContact = {
    _type: 'sidebarContact',
    variant: 'compact',
    ctaLabel: text(contactButton),
    ctaHref: attr(contactButton, 'href'),
  };

  const mediaFigure = layout.querySelector('.product-main-image');
  const shortcutsEl = layout.querySelector('.product-gallery-shortcuts');
  const shortcuts = shortcutsEl
    ? elements(shortcutsEl)
        .filter((a) => a.querySelector('img'))
        .map((a) => ({
          href: attr(a, 'href'),
          ariaLabel: attr(a, 'aria-label'),
          image: image(a.querySelector('img')),
          width: Number(attr(a.querySelector('img'), 'width') ?? 120),
          height: Number(attr(a.querySelector('img'), 'height') ?? 80),
        }))
    : [];
  const galleryCtaEl = shortcutsEl?.querySelector('a.text-link');
  const copy = layout.querySelector('.product-summary-copy');
  const titleEl = copy.querySelector('h1');
  const primary = copy.querySelector('.product-summary-actions a.button');
  const secondary = copy.querySelector('.product-summary-actions a.product-specification-link');
  const summary = {
    _type: 'productSummaryGrid',
    media: figureImage(mediaFigure),
    shortcuts,
    ...(galleryCtaEl ? {galleryCta: {label: text(galleryCtaEl), href: attr(galleryCtaEl, 'href')}} : {}),
    brandLabel: text(copy.querySelector('.product-brand-label')),
    heading: ownTitle(titleEl),
    fullName: text(titleEl.querySelector('.product-full-name')),
    identityTag: text(copy.querySelector('.product-identity-tag')),
    focus: text(copy.querySelector('.product-summary-focus')),
    facts: factsOf(copy.querySelector('.product-selection-facts')),
    primaryCta: {label: text(primary), href: attr(primary, 'href')},
    secondaryCta: {label: text(secondary), href: attr(secondary, 'href')},
  };

  const anchor = nodes.find((node) => hasClass(node, 'anchor-nav'));
  const anchorNav = {
    _type: 'anchorNav',
    items: elements(anchor).map((a) => ({label: text(a), href: attr(a, 'href')})),
  };

  const overview = nodes.find((node) => attr(node, 'id') === 'overview');
  const overviewCol = overview.querySelector(':scope > div');
  const overviewChildren = elements(overviewCol);
  const overviewBody = portableFrom(parse(overviewChildren.slice(1).map((el) => el.outerHTML).join('')));
  const richText = {
    _type: 'richText',
    variant: 'contentGrid',
    anchorId: {current: 'overview'},
    heading: text(overviewCol.querySelector('h2')),
    listClass: 'benefit',
    body: overviewBody,
  };

  const specification = nodes.find((node) => attr(node, 'id') === 'specification');
  const specCol = specification.querySelector('.product-specification-groups > div');
  const specChildren = elements(specCol);
  const groups = [];
  let group = null;
  for (const child of specChildren.slice(1)) {
    const tag = child.tagName?.toLowerCase();
    if (tag === 'h3') {
      group = {groupLabel: text(child), rows: []};
      groups.push(group);
    } else if (tag === 'p' && group) {
      group.note = text(child);
    } else if (child.querySelector?.('table')) {
      if (!group) {
        group = {rows: []};
        groups.push(group);
      }
      const input = tableBlock(child.querySelector('table'), attr(child.querySelector('.table-scroll') ?? child, 'aria-label'));
      group.ariaLabel = input.ariaLabel;
      group.columns = input.columns;
      group.rows = input.rows;
    }
  }
  const specGroups = {
    _type: 'specGroups',
    anchorId: {current: 'specification'},
    heading: text(specCol.querySelector('h2')),
    groups,
  };

  const applications = nodes.find((node) => attr(node, 'id') === 'applications');
  const appCol = applications.querySelector(':scope > div');
  const appTable = tableBlock(
    appCol.querySelector('table'),
    attr(appCol.querySelector('.table-scroll'), 'aria-label'),
  );
  const pillLinks = elements(appCol.querySelector('.pill-links')).map((a) => ({
    label: text(a).replace('›', '').trim(),
    href: attr(a, 'href'),
  }));
  const applicationTable = {
    _type: 'applicationTable',
    anchorId: {current: 'applications'},
    heading: text(appCol.querySelector('h2')),
    intro: text(appCol.querySelector('p')),
    subheading: text(appCol.querySelector('h3')),
    ariaLabel: appTable.ariaLabel,
    columns: {
      industryLabel: appTable.columns?.[0]?.label,
      functionLabel: appTable.columns?.[1]?.label,
      dosage: appTable.columns?.[2]?.label,
    },
    rows: appTable.rows.map((row) => ({
      industryLabel: row.cells[0],
      functionLabel: row.cells[1],
      dosage: row.cells[2],
    })),
    links: pillLinks,
  };

  const documents = nodes.find((node) => attr(node, 'id') === 'documents');
  const docCol = documents.querySelector(':scope > div');
  const docTable = tableBlock(docCol.querySelector('table'), attr(docCol.querySelector('.table-scroll'), 'aria-label'));
  const docRows = docTable.rows.map((row, index) => {
    const link = docCol.querySelectorAll('tbody tr')[index]?.querySelector('a');
    return {
      label: row.cells[0],
      purpose: row.cells[1],
      ...(link ? {href: attr(link, 'href'), linkLabel: text(link)} : {}),
    };
  });
  const documentTable = {
    _type: 'documentTable',
    anchorId: {current: 'documents'},
    mode: 'link',
    heading: text(docCol.querySelector('h2')),
    intro: text(docCol.querySelector('p')),
    ariaLabel: docTable.ariaLabel,
    columns: {
      documentLabel: docTable.columns?.[0]?.label,
      purposeLabel: docTable.columns?.[1]?.label,
      enquiryLabel: docTable.columns?.[2]?.label,
    },
    rows: docRows,
  };

  const gallerySection = nodes.find((node) => attr(node, 'id') === 'product-gallery');
  const galleryEl = gallerySection.querySelector('.ingredient-gallery');
  const ingredientGallery = {
    _type: 'ingredientGallery',
    anchorId: {current: 'product-gallery'},
    heading: text(gallerySection.querySelector('h2')),
    variant: hasClass(galleryEl, 'product-gallery-single') ? 'single' : 'grid',
    images: elements(galleryEl).map((figure) => ({
      id: attr(figure, 'id'),
      image: image(figure.querySelector('img')),
      alt: attr(figure.querySelector('img'), 'alt'),
      caption: text(figure.querySelector('figcaption')),
    })),
  };

  const faqSection = nodes.find((node) => attr(node, 'id') === 'product-faq');
  const faq = {
    _type: 'faqAccordion',
    anchorId: {current: 'product-faq'},
    heading: text(faqSection.querySelector('h2')),
    items: faqSection.querySelectorAll('details').map((details) => ({
      question: text(details.querySelector('summary')),
      answer: text(details.querySelector('p')),
    })),
  };

  const products = catalogProducts(pages);
  const relatedSection = nodes.find(
    (node) => node.querySelector('.related-ingredients') && hasClass(node, 'section'),
  );
  const relatedHeading = relatedSection.querySelector('.section-heading');
  const relatedProducts = {
    _type: 'relatedProducts',
    heading: text(relatedHeading.querySelector('h2')),
    ctaLabel: text(relatedHeading.querySelector('a.text-link')),
    ctaHref: attr(relatedHeading.querySelector('a.text-link'), 'href'),
    viewLabel: text(relatedSection.querySelector('.related-ingredient > a')),
    products: elements(relatedSection.querySelector('.related-ingredients'))
      .map((article) => {
        const slug = slugOf(attr(article.querySelector('h3 a'), 'href'));
        const product = products.find((candidate) => candidate.slug.current === slug);
        return product ? {...product, title: text(article.querySelector('h3 a')).replace('›', '').trim()} : undefined;
      })
      .filter(Boolean),
  };

  return {
    doc: {
      _type: 'productCategory',
      categoryKey: activeKey,
      title: ownTitle(titleEl),
      slug: {current: activeKey},
      breadcrumbs: crumbsOf(crumbs),
      sections: [familyMenu, sidebarContact, summary, anchorNav, richText, specGroups, applicationTable, documentTable, ingredientGallery, faq, relatedProducts],
    },
    refs: {products},
  };
}
