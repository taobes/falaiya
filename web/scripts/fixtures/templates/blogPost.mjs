import {parse} from 'node-html-parser';
import {attr, elements, hasClass, portableFrom, root, slugOf, text} from '../dom.mjs';
import {catalogProducts} from '../catalog.mjs';

function blogPosts(pages) {
  const doc = root(pages.blog.html);
  return elements(doc.querySelector('.blog-list')).map((item) => {
    const link = item.querySelector('h2 a');
    const meta = item.querySelector('.article-meta');
    const label = text(meta).split('·')[0].trim();
    return {
      _id: `blogPost.${slugOf(attr(link, 'href'))}`,
      _type: 'blogPost',
      title: text(link),
      href: attr(link, 'href'),
      slug: {current: slugOf(attr(link, 'href'))},
      categoryLabel: label,
      categoryKey: label.toLowerCase().replace(/&/g, '').replace(/\s+/g, '-'),
      dateLabel: text(meta.querySelector('time')),
      publishedAt: attr(meta.querySelector('time'), 'datetime'),
      excerpt: text(item.querySelector('p:not(.article-meta)')),
    };
  });
}

export async function extract({page, pages}) {
  const doc = root(page.html);
  const nodes = elements(doc);
  const layout = nodes.find((node) => hasClass(node, 'article-layout'));
  const article = layout.querySelector('.article-body');
  const aside = layout.querySelector('.article-sidebar');

  const crumbsEl = doc.querySelector('.breadcrumbs');
  const breadcrumbs = [];
  for (const node of crumbsEl.childNodes) {
    if (node.nodeType === 1 && node.tagName?.toLowerCase() === 'a') {
      breadcrumbs.push({label: text(node), href: attr(node, 'href')});
    } else if (node.nodeType === 3) {
      const value = node.text.replace(/\s+/g, ' ').trim();
      if (value && value !== '/') breadcrumbs.push({label: value});
    }
  }

  const meta = article.querySelector('.article-meta');
  const body = [];
  elements(article)
    .filter((node) => node.tagName?.toLowerCase() === 'section')
    .forEach((section) => {
      body.push(...portableFrom(parse(section.innerHTML)));
    });

  const nextEl = article.querySelector('.article-next');
  const nextLinks = nextEl ? elements(nextEl) : [];
  const articleNext = nextEl
    ? {
        backLabel: text(nextLinks[0]),
        backHref: attr(nextLinks[0], 'href'),
        ctaLabel: text(nextLinks[1]),
        ctaHref: attr(nextLinks[1], 'href'),
      }
    : undefined;

  const headings = {products: '', application: '', articles: ''};
  const relatedProducts = [];
  const moreArticles = [];
  let relatedApplication = '';
  let relatedApplicationHref = '';
  let current = '';
  for (const node of elements(aside)) {
    const tag = node.tagName?.toLowerCase();
    if (tag === 'h2') {
      current = text(node);
      continue;
    }
    if (tag !== 'a') continue;
    const href = attr(node, 'href') ?? '';
    if (href.includes('/products/')) {
      if (!headings.products) headings.products = current;
      relatedProducts.push({slug: slugOf(href), title: text(node.querySelector('strong')) || text(node)});
    } else if (href.includes('/blog/')) {
      if (!headings.articles) headings.articles = current;
      moreArticles.push(slugOf(href));
    } else {
      if (!headings.application) headings.application = current;
      relatedApplication = text(node);
      relatedApplicationHref = href;
    }
  }

  const products = catalogProducts(pages);
  const resolvedProducts = relatedProducts
    .map((entry) => {
      const product = products.find((candidate) => candidate.slug.current === entry.slug);
      return product ? {...product, title: entry.title} : undefined;
    })
    .filter(Boolean);

  return {
    doc: {
      _type: 'blogPost',
      breadcrumbs,
      title: text(article.querySelector('h1')),
      slug: {current: slugOf(page.path)},
      excerpt: text(article.querySelector('.article-lead')),
      categoryLabel: text(meta).split('·')[0].trim(),
      categoryKey: text(meta).split('·')[0].trim().toLowerCase().replace(/&/g, '').replace(/\s+/g, '-'),
      dateLabel: text(meta.querySelector('time')),
      publishedAt: attr(meta.querySelector('time'), 'datetime'),
      body,
      articleContents: {
        enabled: true,
        heading: text(article.querySelector('.article-contents strong')),
        ariaLabel: attr(article.querySelector('.article-contents'), 'aria-label'),
      },
      articleNext,
      articleSidebar: {
        relatedProductsHeading: headings.products,
        relatedProducts: resolvedProducts,
        relatedApplicationHeading: headings.application,
        relatedApplication,
        relatedApplicationHref,
        moreArticlesHeading: headings.articles,
        moreArticles: moreArticles.map((slug) => `blogPost.${slug}`),
      },
    },
    refs: {products, posts: blogPosts(pages)},
  };
}
