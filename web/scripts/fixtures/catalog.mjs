/** Extract the 11 catalog products from the products-index snapshot. */
import {parse} from 'node-html-parser';
import {attr, elements, hasClass, image, root, slugOf, text} from './dom.mjs';

function afterStrong(p) {
  const html = p?.innerHTML ?? '';
  const index = html.indexOf('</strong>');
  return text(parse(index >= 0 ? html.slice(index + '</strong>'.length) : html));
}

export function catalogProducts(pages) {
  const doc = root(pages.products.html);
  const list = doc.querySelector('.catalog-product-list');
  const products = elements(list)
    .filter((article) => hasClass(article, 'catalog-product'))
    .map((article) => {
      const link = article.querySelector('.product-catalog-name a');
      const href = attr(link, 'href');
      const attributes = elements(article.querySelector('.product-catalog-attributes')).filter(
        (p) => p.tagName?.toLowerCase() === 'p',
      );
      const img = article.querySelector('img');
      const imageData = image(img, {caption: text(article.querySelector('figcaption'))});
      const title = text(link);
      return {
        _id: `product.${slugOf(href)}`,
        _type: 'product',
        title,
        slug: {_type: 'slug', current: slugOf(href)},
        href,
        url: href,
        identityTag: text(article.querySelector('.product-identity-tag')),
        fullLabel: text(article.querySelector('.product-full-label')),
        form: afterStrong(attributes[0]),
        applicationsLabel: text(attributes[1]?.querySelector('strong')),
        formLabel: text(attributes[0]?.querySelector('strong')),
        applicationText: afterStrong(attributes[1]),
        applicationKeys: (attr(article, 'data-apps') ?? '').split(/\s+/).filter(Boolean),
        focus: text(article.querySelector('.product-catalog-focus')),
        image: imageData,
        imageCaption: text(article.querySelector('figcaption')),
        metaLabel: 'FOOD EMULSIFIER',
        viewAriaLabel: attr(article.querySelector('.catalog-thumb'), 'aria-label'),
        contactHref: attr(article.querySelector('.product-catalog-actions .button'), 'href'),
        catalog: {
          fullLabel: text(article.querySelector('.product-full-label')),
          form: afterStrong(attributes[0]),
          focus: text(article.querySelector('.product-catalog-focus')),
          imageCaption: text(article.querySelector('figcaption')),
          metaLabel: 'FOOD EMULSIFIER',
          formLabel: text(attributes[0]?.querySelector('strong')),
          applicationsLabel: text(attributes[1]?.querySelector('strong')),
          searchText: attr(article, 'data-search'),
          viewAriaLabel: attr(article.querySelector('.catalog-thumb'), 'aria-label'),
          contactHref: attr(article.querySelector('.product-catalog-actions .button'), 'href'),
        },
      };
    });
  return products;
}

export function productBySlug(pages, slug) {
  return catalogProducts(pages).find((product) => product.slug.current === slug);
}
