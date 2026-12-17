import {attr, cls, elements, hasClass, image, lines, root, slugOf, text} from '../dom.mjs';
import {catalogProducts, productBySlug} from '../catalog.mjs';

function postIndex(pages) {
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
      excerpt: text(item.querySelector('p:not(.article-meta)')),
    };
  });
}

export async function extract({locale, page, pages}) {
  const nodes = elements(root(page.html));
  const products = catalogProducts(pages);
  const posts = postIndex(pages);

  const heroEl = nodes.find((node) => hasClass(node, 'home-banner'));
  const banner = heroEl.querySelector('.banner-content');
  const headingEl = banner.querySelector('h1');
  const bodyEl = banner.querySelector('p:not(.banner-kicker)');
  const controls = heroEl.querySelector('.banner-ui');
  const slides = elements(heroEl.querySelector('.banner-slides')).map((slide) => {
    const label = attr(slide, 'aria-label') ?? '';
    const img = slide.querySelector('img');
    return {
      image: image(img),
      alt: attr(img, 'alt'),
      label: label.includes(':') ? label.slice(label.indexOf(':') + 1).trim() : label,
      ariaLabel: label,
    };
  });
  const dots = heroEl.querySelectorAll('.banner-dot');
  slides.forEach((slide, index) => {
    if (dots[index]) slide.dotAriaLabel = attr(dots[index], 'aria-label');
  });
  const actionLinks = elements(banner.querySelector('.actions'));
  const hero = {
    _type: 'hero',
    ariaLabel: attr(heroEl, 'aria-label'),
    eyebrow: text(banner.querySelector('.banner-kicker')),
    headingLines: lines(headingEl),
    bodyLines: lines(bodyEl),
    cta: {label: text(actionLinks[0]), href: attr(actionLinks[0], 'href')},
    secondaryCta: {label: text(actionLinks[1]), href: attr(actionLinks[1], 'href')},
    slides,
    controls: {
      prevLabel: attr(controls.querySelector('.banner-prev'), 'aria-label'),
      nextLabel: attr(controls.querySelector('.banner-next'), 'aria-label'),
      pauseLabel: attr(controls.querySelector('.banner-play'), 'aria-label'),
      dotsLabel: attr(controls.querySelector('.banner-dots'), 'aria-label'),
      artLabel: text(controls.querySelector('.banner-art-label')),
    },
  };

  const buyer = nodes.find((node) => hasClass(node, 'buyer-strip'));
  const buyerStrip = {_type: 'buyerStrip', items: elements(buyer.querySelector('.wrap')).map((el) => text(el))};

  const companyEl = nodes.find((node) => hasClass(node, 'home-company'));
  const companyCopy = companyEl.querySelector('.company-copy');
  const companyParagraphs = elements(companyCopy).filter(
    (el) => el.tagName?.toLowerCase() === 'p' && !hasClass(el, 'brand-eyebrow') && !hasClass(el, 'company-positioning'),
  );
  const company = {
    _type: 'splitImageText',
    variant: 'homeCompany',
    eyebrow: text(companyCopy.querySelector('.brand-eyebrow')),
    headingLines: lines(companyCopy.querySelector('h2')),
    leadParagraph: text(companyCopy.querySelector('.company-positioning')),
    paragraphs: companyParagraphs.map((el) => text(el)),
    bullets: elements(companyCopy.querySelector('ul')).map((li) => text(li)),
    cta: {label: text(companyCopy.querySelector('a.button')), href: attr(companyCopy.querySelector('a.button'), 'href')},
    image: image(companyEl.querySelector('img.company-main')),
    secondaryImage: image(companyEl.querySelector('img.company-small')),
  };

  const productEl = nodes.find((node) => hasClass(node, 'home-product-section'));
  const featuredLinks = elements(productEl.querySelector('.home-product-grid')).map((article) => {
    const anchor = article.querySelector('a.home-product-photo');
    const slug = slugOf(attr(anchor, 'href'));
    const catalog = productBySlug(pages, slug);
    const img = anchor.querySelector('img');
    return {
      ...(catalog ?? {}),
      href: attr(anchor, 'href'),
      slug: {current: slug},
      title: text(article.querySelector('h3 a')),
      identityTag: text(article.querySelector('.product-number')),
      fullLabel: text(article.querySelector('.home-product-copy p')),
      image: image(img),
      imageCaption: text(article.querySelector('.catalog-image-note')),
    };
  });
  const productSection = {
    _type: 'productGrid',
    variant: 'homeFeatured',
    heading: text(productEl.querySelector('.section-heading h2')),
    summary: text(productEl.querySelector('.brand-section-summary p')),
    cta: {
      label: text(productEl.querySelector('.brand-section-summary a')),
      href: attr(productEl.querySelector('.brand-section-summary a'), 'href'),
    },
    products: featuredLinks,
    viewLabel: text(productEl.querySelector('.home-product a.text-link')),
  };
  const rangeEl = productEl.querySelector('.product-range-index');
  const rangeIndex = {
    _type: 'productRangeIndex',
    heading: text(rangeEl.querySelector('h3')),
    items: elements(rangeEl.querySelector(':scope > div')).map((a) => ({
      href: attr(a, 'href'),
      label: text(a.childNodes.find((node) => node.nodeType === 3)) || text(a).replace(text(a.querySelector('span')), '').trim(),
      badge: text(a.querySelector('span')),
    })),
  };

  const technicalEl = nodes.find((node) => hasClass(node, 'home-technical'));
  const techText = technicalEl.querySelector('.technical-layout > div');
  const technical = {
    _type: 'technicalPanel',
    headingLines: lines(techText.querySelector('h2')),
    body: text(techText.querySelector('p')),
    bullets: elements(techText.querySelector('ul')).map((li) => text(li)),
    cta: {label: text(techText.querySelector('a.button')), href: attr(techText.querySelector('a.button'), 'href')},
    images: elements(technicalEl.querySelector('.technical-photos'))
      .filter((el) => el.tagName?.toLowerCase() === 'img')
      .map((img) => ({image: image(img), alt: attr(img, 'alt')})),
    note: text(technicalEl.querySelector('.technical-photos p')),
  };

  const appEl = nodes.find((node) => hasClass(node, 'home-applications'));
  const appShowcase = {
    _type: 'applicationShowcase',
    heading: text(appEl.querySelector('.section-heading h2')),
    summary: text(appEl.querySelector('.brand-section-summary p')),
    cta: {
      label: text(appEl.querySelector('.brand-section-summary a')),
      href: attr(appEl.querySelector('.brand-section-summary a'), 'href'),
    },
    image: image(appEl.querySelector('.home-app-photo img'), {caption: text(appEl.querySelector('.home-app-photo span'))}),
    items: elements(appEl.querySelector('.application-list')).map((a) => ({
      title: text(a.querySelector('h3')),
      description: text(a.querySelector('p')),
      href: attr(a, 'href'),
    })),
  };

  const docEl = nodes.find((node) => hasClass(node, 'home-documents'));
  const docText = docEl.querySelector('.documentation-layout > div');
  const documentBand = {
    _type: 'documentBand',
    headingLines: lines(docText.querySelector('h2')),
    body: text(docText.querySelector('p')),
    cta: {label: text(docText.querySelector('a.button')), href: attr(docText.querySelector('a.button'), 'href')},
    items: elements(docEl.querySelector('ul')).map((li) => ({
      title: text(li.querySelector('strong')),
      description: text(li.querySelector('span')),
    })),
  };

  const faqEl = nodes.find((node) => hasClass(node, 'home-faq-band'));
  const faq = {
    _type: 'faqAccordion',
    heading: text(faqEl.querySelector('h2')),
    items: elements(faqEl.querySelector('.home-faq > div:last-child')).map((details) => ({
      question: text(details.querySelector('summary')),
      answer: text(details.querySelector('p')),
    })),
  };

  const blogEl = nodes.find((node) => hasClass(node, 'home-blog-band'));
  const blogHeading = blogEl.querySelector('.section-heading');
  const homePostLinks = elements(blogEl.querySelector('.home-blog-links')).map((article) => ({
    href: attr(article.querySelector('h3 a'), 'href'),
    link: article.querySelector('a.text-link'),
  }));
  const blogTeaser = {
    _type: 'blogTeaser',
    heading: text(blogHeading.querySelector('h2')),
    subheading: text(blogHeading.querySelector('p')),
    cta: {label: text(blogHeading.querySelector('a.text-link')), href: attr(blogHeading.querySelector('a.text-link'), 'href')},
    readMoreLabel: text(homePostLinks[0]?.link),
    posts: homePostLinks.map((item) => posts.find((post) => post.href === item.href)).filter(Boolean),
  };

  return {
    doc: {
      sections: [
        hero,
        buyerStrip,
        company,
        productSection,
        rangeIndex,
        technical,
        appShowcase,
        documentBand,
        faq,
        blogTeaser,
      ],
    },
    refs: {products, posts},
  };
}
