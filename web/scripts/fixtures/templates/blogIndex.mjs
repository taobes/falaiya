import {attr, cls, elements, hasClass, root, slugOf, text} from '../dom.mjs';

function header(section) {
  const crumbsEl = section.parentNode?.querySelector('.breadcrumbs') ?? section.querySelector('.breadcrumbs');
  const crumbs = [];
  for (const node of crumbsEl.childNodes) {
    if (node.nodeType === 1 && node.tagName?.toLowerCase() === 'a') {
      crumbs.push({label: text(node), href: attr(node, 'href')});
    } else if (node.nodeType === 3) {
      const value = node.text.replace(/\s+/g, ' ').trim();
      if (value && value !== '/') crumbs.push({label: value});
    }
  }
  return {
    _type: 'pageHeader',
    variant: 'innerBanner',
    breadcrumbs: crumbs,
    heading: text(section.querySelector('h1')),
    subheading: text(section.querySelector('p')),
  };
}

export async function extract({page}) {
  const doc = root(page.html);
  const nodes = elements(doc);
  const headerNode = nodes.find((node) => hasClass(node, 'inner-banner'));
  const layout = nodes.find((node) => hasClass(node, 'blog-layout'));
  const aside = layout.querySelector('.blog-sidebar');
  const main = layout.querySelector(':scope > div');
  const categories = aside.querySelector('.blog-categories');
  const contact = aside.querySelector('.sidebar-contact');

  const posts = elements(doc.querySelector('.blog-list')).map((item) => {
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

  const sections = [
    header(headerNode),
    {
      _type: 'blogLayout',
      layout: 'withSidebar',
      sidebarPosition: 'left',
    },
    {
      _type: 'blogSidebar',
      heading: text(aside.querySelector('h2')),
      blocks: ['blogCategories', 'sidebarContact'],
      sidebarContact: {
        heading: text(contact.querySelector('h3')),
        body: text(contact.querySelector('p')),
        ctaLabel: text(contact.querySelector('a.button')),
        ctaHref: attr(contact.querySelector('a.button'), 'href'),
      },
    },
    {
      _type: 'blogCategories',
      ariaLabel: attr(categories, 'aria-label'),
      showCounts: true,
      items: elements(categories).map((button, index) => {
        const label = text(button.childNodes.find((node) => node.nodeType === 3));
        return {
          label,
          categoryKey:
            index === 0 ? 'all' : label.toLowerCase().replace(/&/g, '').replace(/\s+/g, '-'),
        };
      }),
    },
    {
      _type: 'blogList',
      title: text(main.querySelector('.catalog-title h2')),
      countLabel: text(main.querySelector('#blog-count')),
      readMoreLabel: text(main.querySelector('.blog-list-item a.text-link')),
      emptyTitle: text(main.querySelector('#blog-empty h2')),
      emptyBody: text(main.querySelector('#blog-empty p')),
      emptyCta: {label: text(main.querySelector('#blog-empty button'))},
    },
  ];

  return {doc: {sections}, refs: {posts}};
}
