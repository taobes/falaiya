import {attr, cls, elements, figureImage, hasClass, image, lines, root, slugOf, tableInput, text} from '../dom.mjs';
import {catalogProducts} from '../catalog.mjs';

function breadcrumbItems(scope) {
  const crumbsEl = scope.querySelector('.breadcrumbs');
  const items = [];
  for (const node of crumbsEl.childNodes) {
    if (node.nodeType === 1 && node.tagName?.toLowerCase() === 'a') {
      items.push({label: text(node), href: attr(node, 'href')});
    } else if (node.nodeType === 3) {
      const value = node.text.replace(/\s+/g, ' ').trim();
      if (value && value !== '/') items.push({label: value});
    }
  }
  return items;
}

function slotOf(scope) {
  const slot = scope.querySelector('.application-image-slot');
  const placeholder = slot?.querySelector('.scene-placeholder');
  if (!slot) return undefined;
  return {
    file: attr(slot, 'data-image-slot'),
    alt: attr(slot, 'data-alt'),
    ariaLabel: attr(placeholder, 'aria-label'),
    title: text(placeholder.querySelector('.scene-placeholder-title')),
    description: text(placeholder.querySelector('.scene-placeholder-description')),
    note: text(placeholder.querySelector('.scene-placeholder-note')),
  };
}

export async function extract({page, pages}) {
  const nodes = elements(root(page.html));
  const hero = nodes.find((node) => hasClass(node, 'application-hero'));
  const intro = hero.querySelector('.application-intro-visual');
  const heroSection = {
    _type: 'applicationHero',
    breadcrumbItems: breadcrumbItems(hero),
    heading: text(intro.querySelector('h1')),
    introBody: text(intro.querySelector('p.lead')),
    placeholder: slotOf(intro.querySelector('.application-feature-figure')),
  };

  const main = nodes.find((node) => hasClass(node, 'section') && node.querySelector('.application-points'));
  const points = main.querySelector('.application-points');
  const pointsSection = {
    _type: 'applicationPoints',
    showHeading: true,
    heading: text(main.querySelector('.section-heading h2')),
    items: elements(points).map((article) => ({
      title: text(article.querySelector('h3')),
      description: text(article.querySelector('p')),
    })),
  };

  const selection = main.querySelector('.application-selection');
  const table = tableInput(selection);
  const selectionSection = {
    _type: 'applicationSelection',
    heading: text(selection.querySelector('h3')),
    intro: text(selection.querySelector('p')),
    table: {
      _type: 'richTable',
      ariaLabel: table.ariaLabel,
      columns: table.columns,
      rows: table.rows,
      linkCells: table.rows.flatMap((row, rowIndex) =>
        row.cells[0] && selection.querySelectorAll('tbody tr')[rowIndex]?.querySelector('a')
          ? [
              {
                row: rowIndex,
                cell: 0,
                label: row.cells[0],
                href: attr(selection.querySelectorAll('tbody tr')[rowIndex].querySelector('a'), 'href'),
              },
            ]
          : [],
      ),
    },
  };

  const brief = main.querySelector('.brief-panel');
  const briefSection = {
    _type: 'briefPanel',
    heading: text(brief.querySelector('h3')),
    body: text(brief.querySelector('p')),
    ctaLabel: text(brief.querySelector('a.button')).replace('›', '').trim(),
    href: attr(brief.querySelector('a.button'), 'href'),
    ctaArrow: true,
  };

  const products = catalogProducts(pages);
  const gridSectionEl = nodes.find((node) => hasClass(node, 'pale-section') && node.querySelector('.product-grid'));
  const heading = gridSectionEl.querySelector('.section-heading');
  const cards = elements(gridSectionEl.querySelector('.product-grid'));
  const cardProducts = cards.map((card) => {
    const href = attr(card.querySelector('h3 a'), 'href');
    const slug = slugOf(href);
    const catalog = products.find((product) => product.slug.current === slug);
    const img = card.querySelector('img');
    const meta = card.querySelectorAll('.card-meta span');
    return {
      ...(catalog ?? {}),
      _id: catalog?._id ?? `product.${slug}`,
      title: text(card.querySelector('h3 a')).replace('›', '').trim(),
      href,
      slug: {current: slug},
      identityTag: text(meta[0]),
      metaLabel: text(meta[1]),
      image: image(img),
      imageCaption: text(card.querySelector('.image-caption')),
      fullLabel: text(card.querySelector('p')),
      focus: text(card.querySelector('.card-foot')),
      applicationKeys: catalog?.applicationKeys ?? [],
    };
  });
  const gridSection = {
    _type: 'productGrid',
    variant: 'cards',
    title: text(heading.querySelector('h2')),
    subheadingLines: lines(heading.querySelector('p')),
    metaLabel: text(cards[0]?.querySelector('.card-meta span:last-child')),
    products: cardProducts,
  };

  const numberEl = nodes.find((node) => node.querySelector('.number-row'));
  const numberSection = {
    _type: 'numberRow',
    variant: 'process',
    heading: text(numberEl.querySelector('h2')),
    items: numberEl.querySelectorAll('.number-row').map((row) => ({
      index: text(row.querySelector('span')),
      title: text(row.querySelector('h3')),
      description: text(row.querySelector('p')),
    })),
  };

  return {
    doc: {
      sections: [heroSection, pointsSection, selectionSection, briefSection, gridSection, numberSection],
    },
    refs: {products},
  };
}
