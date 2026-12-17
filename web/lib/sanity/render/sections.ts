import {attrs, cls, esc, renderImage, renderPortable, renderTable} from './html';
import type {Dict, RenderContext, Section} from './types';
import {
  breadcrumbs,
  catalogCard,
  cta,
  familyMenuNav,
  figure,
  headingTag,
  homeProductCard,
  imageSlot,
  lineText,
  paragraph,
  productCard,
  productHref,
  rangeLinks,
  relatedCard,
  sectionHeading,
  type ProductView,
} from './parts';

function paleSection(section: Section, inner: string, className = 'wrap section'): string {
  const id = section.anchorId?.current ?? section.anchorId;
  if (section.background === 'pale') {
    return `<section${attrs({id})} class="pale-section"><div class="${className}">${inner}</div></section>`;
  }
  return `<section${attrs({id})} class="${className}">${inner}</section>`;
}

function sectionId(section: Section): string | undefined {
  return section.anchorId?.current ?? section.anchorId;
}

/* ------------------------------------------------------------------ */
/* Headers                                                             */
/* ------------------------------------------------------------------ */

export function renderPageHeader(section: Section): string {
  const crumbs = section.showBreadcrumbs === false ? '' : breadcrumbs(section.breadcrumbs);
  if (section.variant === 'innerBanner') {
    return `${crumbs}<section class="inner-banner"><div class="wrap">${headingTag(section, 'h1')}${paragraph(section.subheading)}</div></section>`;
  }
  return `${crumbs}<section class="page-intro wrap">${headingTag(section, 'h1')}${paragraph(section.subheading, 'lead')}</section>`;
}

/* ------------------------------------------------------------------ */
/* Home                                                                */
/* ------------------------------------------------------------------ */

export function renderHero(section: Section): string {
  const slides: Dict[] = section.slides ?? [];
  const controls = section.controls ?? {};
  const count = slides.length;
  const slideHtml = slides
    .map((slide, index) => {
      const active = index === 0;
      return `<div${attrs({class: cls('banner-slide', active && 'is-active'), role: 'group', 'aria-roledescription': 'slide', 'aria-label': slide.ariaLabel ?? `${index + 1} of ${count}: ${slide.label ?? ''}`, 'aria-hidden': active ? 'false' : 'true'})}>${renderImage(
        slide.image,
        {loading: active ? undefined : 'lazy', alt: slide.alt},
      )}</div>`;
    })
    .join('');
  const dots = slides
    .map(
      (slide, index) =>
        `<button${attrs({type: 'button', class: cls('banner-dot', index === 0 && 'is-active'), 'aria-label': slide.dotAriaLabel ?? `Show banner ${index + 1}: ${slide.label ?? ''}`, 'aria-current': index === 0 ? 'true' : undefined})}></button>`,
    )
    .join('');
  const actions = [cta(section, 'cta'), cta(section, 'secondaryCta', 'button secondary')].join('');
  const body = Array.isArray(section.bodyLines) && section.bodyLines.length
    ? section.bodyLines.map((line: string) => esc(line)).join('<br>')
    : esc(section.subheading ?? '');
  return `<section${attrs({class: 'home-banner banner-carousel', 'aria-roledescription': 'carousel', 'aria-label': section.ariaLabel, tabindex: '0'})}><div class="banner-media"><div class="banner-slides">${slideHtml}</div><div class="banner-shade"></div><div class="banner-ui" hidden><button class="banner-arrow banner-prev" type="button" aria-label="${esc(
    controls.prevLabel ?? '',
  )}"><span aria-hidden="true">‹</span></button><button class="banner-arrow banner-next" type="button" aria-label="${esc(
    controls.nextLabel ?? '',
  )}"><span aria-hidden="true">›</span></button><span class="banner-art-label">${esc(controls.artLabel ?? '')}</span><div class="banner-controls"><div class="banner-dots" role="group" aria-label="${esc(
    controls.dotsLabel ?? '',
  )}">${dots}</div><button class="banner-play" type="button" aria-label="${esc(
    controls.pauseLabel ?? '',
  )}"><span aria-hidden="true">Ⅱ</span></button><span class="banner-counter" aria-hidden="true">1 / ${count}</span></div></div></div><div class="wrap banner-content"><p class="banner-kicker">${esc(
    section.eyebrow ?? '',
  )}</p>${headingTag(section, 'h1')}<p>${body}</p><div class="actions">${actions}</div></div><span class="banner-status screen-reader-only" role="status" aria-live="polite" aria-atomic="true"></span></section>`;
}

export function renderBuyerStrip(section: Section): string {
  const items: string[] = section.items ?? [];
  return `<div class="buyer-strip"><div class="wrap">${items.map((item) => `<span>${esc(item)}</span>`).join('')}</div></div>`;
}

export function renderHomeCompany(section: Section): string {
  const paragraphs: string[] = section.paragraphs ?? [];
  return `<section class="section wrap home-company"><div class="company-photos">${renderImage(section.image, {
    className: 'company-main',
    loading: 'lazy',
  })}${renderImage(section.secondaryImage, {className: 'company-small', loading: 'lazy'})}</div><div class="company-copy"><p class="brand-eyebrow">${esc(
    section.eyebrow ?? '',
  )}</p>${headingTag(section, 'h2')}<p class="company-positioning">${esc(section.leadParagraph ?? '')}</p>${paragraphs
    .map((item) => paragraph(item))
    .join('')}<ul class="company-bullets">${(section.bullets ?? []).map((item: string) => `<li>${esc(item)}</li>`).join('')}</ul>${cta(
    section,
  )}</div></section>`;
}

export function renderTechnicalPanel(section: Section): string {
  const images: Dict[] = section.images ?? [];
  return `<section class="home-technical"><div class="wrap technical-layout"><div>${headingTag(
    section,
    'h2',
  )}${paragraph(section.body)}<ul>${(section.bullets ?? []).map((item: string) => `<li>${esc(item)}</li>`).join('')}</ul>${cta(
    section,
  )}</div><div class="technical-photos">${images
    .map((item) => renderImage(item.image, {loading: 'lazy', alt: item.alt}))
    .join('')}${paragraph(section.note)}</div></div></section>`;
}

export function renderHomeProductSection(section: Section, ctx: RenderContext, range: Section | undefined): string {
  const products: ProductView[] = Array.isArray(section.products) && section.products.length
    ? section.products
    : (ctx.refs.products ?? []).slice(0, section.limit ?? 4);
  const action = section.cta?.label ? cta(section, 'cta', 'text-link') : '';
  const rangeIndex = range ? renderProductRangeIndexBare(range) : '';
  return `<section class="home-product-section section"><div class="wrap"><div class="section-heading brand-section-heading">${headingTag(
    section,
    'h2',
  )}<div class="brand-section-summary">${paragraph(section.summary)}${action}</div></div><div class="home-product-grid featured-four">${products
    .map((product) => homeProductCard(product, ctx.locale, section.viewLabel ?? 'View Details ›'))
    .join('')}</div>${rangeIndex}</div></section>`;
}

export function renderProductRangeIndexBare(section: Section): string {
  const items: Dict[] = section.items ?? [];
  return `<div class="product-range-index">${headingTag(section, 'h3')}<div>${items
    .map(
      (item) =>
        `<a${attrs({href: item.href})}>${esc(item.label ?? '')}<span>${esc(item.badge ?? '')}</span></a>`,
    )
    .join('')}</div></div>`;
}

export function renderHomeApplications(section: Section): string {
  const items: Dict[] = section.items ?? [];
  return `<section class="section wrap home-applications"><div class="section-heading brand-section-heading">${headingTag(
    section,
    'h2',
  )}<div class="brand-section-summary">${paragraph(section.summary)}${cta(section, 'cta', 'text-link')}</div></div><div class="home-app-layout"><div class="home-app-photo">${renderImage(
    section.image,
    {loading: 'lazy'},
  )}<span>${esc(section.image?.caption ?? '')}</span></div><div class="application-list">${items
    .map(
      (item) =>
        `<a${attrs({href: item.href})}><h3>${esc(item.title ?? '')}</h3>${paragraph(item.description)}<span>›</span></a>`,
    )
    .join('')}</div></div></section>`;
}

export function renderDocumentBand(section: Section): string {
  return `<section class="section home-documents"><div class="wrap documentation-layout"><div>${headingTag(
    section,
    'h2',
  )}${paragraph(section.body)}${cta(section)}</div><ul>${(section.items ?? [])
    .map((item: Dict) => `<li><strong>${esc(item.title ?? '')}</strong><span>${esc(item.description ?? '')}</span></li>`)
    .join('')}</ul></div></section>`;
}

export function renderFaqAccordion(section: Section): string {
  const details = (section.items ?? [])
    .map((item: Dict) => `<details><summary>${esc(item.question ?? '')}</summary>${paragraph(item.answer)}</details>`)
    .join('');
  return `<section class="home-faq-band"><div class="section wrap home-faq">${sectionHeading(section)}<div>${details}</div></div></section>`;
}

export function renderBlogTeaser(section: Section, ctx: RenderContext): string {
  const posts: Dict[] = Array.isArray(section.posts) && section.posts.length
    ? section.posts
    : (ctx.refs.posts ?? []).slice(0, section.limit ?? 3);
  const showHeading = section.heading || section.subheading;
  const head = showHeading
    ? `<div class="section-heading"><div>${headingTag(section, 'h2')}${paragraph(section.subheading)}</div>${cta(
        section,
        'cta',
        'text-link',
      )}</div>`
    : '';
  return `<section class="home-blog-band"><div class="section wrap">${head}<div class="home-blog-links">${posts
    .map(
      (post) =>
        `<article><p class="article-meta">${esc(post.categoryLabel ?? '')}</p><h3><a href="${esc(post.href ?? '')}">${esc(
          post.title ?? '',
        )}</a></h3>${paragraph(post.excerpt)}<a class="text-link" href="${esc(post.href ?? '')}">${esc(
          section.readMoreLabel ?? 'Read Article ›',
        )}</a></article>`,
    )
    .join('')}</div></div></section>`;
}

/* ------------------------------------------------------------------ */
/* Split text and galleries                                            */
/* ------------------------------------------------------------------ */

export function renderSplitImageText(section: Section): string {
  if (section.variant === 'homeCompany') return renderHomeCompany(section);
  const paragraphs: string[] = section.paragraphs ?? [];
  const caption = section.image?.caption ? `<figcaption>${esc(section.image.caption)}</figcaption>` : '';
  if (section.variant === 'aboutSupply') {
    return `<section class="wrap section supply-grid wide-rule"><figure class="about-main-photo">${renderImage(section.image, {
      loading: 'lazy',
    })}${caption}</figure><div>${headingTag(section, 'h2')}${paragraph(
      section.leadParagraph,
      'body-large',
    )}${paragraphs.map((item) => paragraph(item)).join('')}</div></section>`;
  }
  if (section.variant === 'qualitySupport') {
    return `<section class="wrap section quality-support-visual wide-rule"><figure class="quality-support-photo">${renderImage(
      section.image,
      {loading: 'lazy', width: 800, height: 600},
    )}${caption}</figure><div>${headingTag(section, 'h2')}${paragraph(
      section.leadParagraph ?? paragraphs[0],
    )}<span class="scope-note">${esc(section.scopeNote ?? '')}</span></div></section>`;
  }
  return `<section class="wrap section"><figure>${renderImage(section.image, {loading: 'lazy'})}${caption}</figure><div>${headingTag(
    section,
    'h2',
  )}${paragraph(section.leadParagraph)}${paragraphs.map((item) => paragraph(item)).join('')}</div></section>`;
}

export function renderGallery(section: Section): string {
  const images: Dict[] = section.images ?? [];
  const body = images.map((image) => figure(image, {loading: 'lazy'})).join('');
  if (section.variant === 'two')
    return `<section class="section wrap">${
      section.heading ? `<div class="section-heading"><div>${headingTag(section, 'h2')}</div></div>` : ''
    }<div class="gallery-two">${body}</div></section>`;
  return `<section class="section wrap"><div class="gallery-grid">${body}</div></section>`;
}

/* ------------------------------------------------------------------ */
/* Rich text                                                           */
/* ------------------------------------------------------------------ */

export function renderRichText(section: Section): string {
  const table = section.table ? renderTable(section.table) : '';
  const result = renderPortable(section.body, {
    bulletClass: section.listClass === 'benefit' ? 'benefit-list' : undefined,
  });
  const scope = section.scopeNote ? `<span class="scope-note">${esc(section.scopeNote)}</span>` : '';
  const heading = headingTag(section, 'h2');
  const id = sectionId(section);
  if (section.variant === 'editorial') {
    return `<article${attrs({id})} class="wrap section editorial"${section.flushTop ? ' style="padding-top:0"' : ''}>${
      result.html
    }${table}</article>`;
  }
  if (section.variant === 'contentGrid') {
    const inner = `<div>${heading}${scope}${result.html}${table}</div>`;
    if (section.background === 'pale') {
      return `<section${attrs({id})} class="pale-section"><div class="wrap section content-grid">${inner}</div></section>`;
    }
    return `<section${attrs({id})} class="wrap section content-grid">${inner}</section>`;
  }
  return paleSection(section, `${heading}${scope}${result.html}${table}`, 'wrap section');
}

/* ------------------------------------------------------------------ */
/* Document list and application grid                                  */
/* ------------------------------------------------------------------ */

export function renderDocumentList(section: Section): string {
  const sub = section.subheading || section.subheadingLines?.length ? renderSubheading(section) : '';
  const head = section.heading || sub
    ? `<div class="section-heading"><div>${headingTag(section, 'h2')}</div>${sub}</div>`
    : '';
  const list = `<div class="document-list">${(section.items ?? [])
    .map(
      (item: Dict) =>
        `<article class="document">${item.index ? `<span>${esc(item.index)}</span>` : ''}<h3>${esc(
          item.title ?? '',
        )}</h3>${paragraph(item.body)}${
          item.ctaLabel ? `<a href="${esc(item.ctaHref ?? '')}">${esc(item.ctaLabel)}</a>` : ''
        }</article>`,
    )
    .join('')}</div>`;
  const note = section.note ? `<p class="download-note">${esc(section.note)}</p>` : '';
  return paleSection(section, `${head}${list}${note}`);
}

function renderSubheading(section: Section): string {
  const lines = section.subheadingLines;
  const body = Array.isArray(lines) && lines.length ? lines.map((line: string) => esc(line)).join('<br>') : esc(section.subheading);
  return `<p>${body}</p>`;
}

export function renderApplicationGrid(section: Section): string {
  const cards = (section.items ?? [])
    .map((item: Dict) => {
      const placeholder = imageSlot({
        file: item.slotFile,
        alt: item.slotAlt,
        ariaLabel: item.slotAriaLabel,
        title: item.slotTitle,
        description: item.slotDescription,
        note: item.slotNote,
      });
      return `<a${attrs({class: cls('application-card', item.appClass, 'scene-card'), href: item.href})}>${placeholder}<div class="application-card-body"><h3>${esc(
        item.title ?? '',
      )}</h3>${paragraph(item.body)}<span class="app-link">${esc(item.linkLabel ?? 'Explore application')}<b>›</b></span></div></a>`;
    })
    .join('');
  return `<section class="section wrap"><div class="application-grid">${cards}</div></section>`;
}

/* ------------------------------------------------------------------ */
/* Application blocks                                                  */
/* ------------------------------------------------------------------ */

export function renderApplicationHero(section: Section): string {
  const placeholder = section.placeholder ? imageSlot(section.placeholder) : '';
  const image = section.image ? figure(section.image, {loading: 'lazy'}) : placeholder;
  return `<div class="application-hero">${breadcrumbs(section.breadcrumbItems)}<section class="wrap application-intro-visual"><div class="application-intro-copy">${headingTag(
    section,
    'h1',
  )}${paragraph(section.introBody ?? section.subheading, 'lead')}</div><figure class="application-feature-figure">${image}</figure></section></div>`;
}

export function renderApplicationPointsBare(section: Section): string {
  const head = section.showHeading ? `<div class="section-heading"><div>${headingTag(section, 'h2')}</div></div>` : '';
  const items = (section.items ?? [])
    .map(
      (item: Dict) =>
        `<article>${section.numbered && item.index ? `<span>${esc(item.index)}</span>` : ''}<h3>${esc(
          item.title ?? '',
        )}</h3>${paragraph(item.description)}</article>`,
    )
    .join('');
  return `${head}<div class="application-points">${items}</div>`;
}

export function renderApplicationSelectionBare(section: Section): string {
  const tag = section.headingLevel === 'h2' ? 'h2' : 'h3';
  const table = section.table ? renderTable(section.table) : '';
  return `<div class="application-selection">${headingTag(section, tag)}${paragraph(section.intro)}${table}</div>`;
}

export function renderBriefPanelBare(section: Section): string {
  const tag = section.headingLevel === 'h2' ? 'h2' : 'h3';
  const arrow = section.ctaArrow === false ? '' : '<span aria-hidden="true">›</span>';
  return `<div class="brief-panel"><div>${headingTag(section, tag)}${paragraph(section.body)}</div><a${attrs({
    class: 'button',
    href: section.href ?? section.ctaHref,
  })}>${esc(section.ctaLabel ?? '')}${arrow}</a></div>`;
}

export function renderNumberRows(section: Section): string {
  const tag = section.headingLevel === 'h3' ? 'h3' : 'h2';
  const rows = (section.items ?? [])
    .map(
      (item: Dict) =>
        `<div class="number-row"><span>${esc(item.index ?? '')}</span><div><h3>${esc(
          item.title ?? '',
        )}</h3>${paragraph(item.description)}</div></div>`,
    )
    .join('');
  return `<section${attrs({id: sectionId(section)})} class="wrap section content-grid"><div>${headingTag(
    section,
    tag,
  )}${rows}</div></section>`;
}

/* ------------------------------------------------------------------ */
/* Product category blocks                                             */
/* ------------------------------------------------------------------ */

export function renderSpecGroups(section: Section): string {
  const groups = (section.groups ?? [])
    .map((group: Dict) => {
      const columns = (group.columns ?? []).map((column: Dict) => ({label: column.label ?? ''}));
      const rows = (group.rows ?? []).map((row: Dict) => ({cells: row.cells ?? []}));
      return `${group.groupLabel ? `<h3>${esc(group.groupLabel)}</h3>` : ''}${group.note ? paragraph(group.note) : ''}${renderTable({
        ariaLabel: group.ariaLabel ?? '',
        columns: columns.length ? columns : undefined,
        rows,
      })}`;
    })
    .join('');
  return `<section${attrs({id: sectionId(section)})} class="pale-section"><div class="wrap section content-grid product-specification-groups"><div>${headingTag(
    section,
    'h2',
  )}${groups}</div></div></section>`;
}

export function renderApplicationTable(section: Section): string {
  const columns = section.columns ?? {};
  const rows = (section.rows ?? []).map((row: Dict) => ({
    cells: [row.industryLabel ?? '', row.functionLabel ?? '', row.dosage ?? ''],
  }));
  const table = renderTable({
    ariaLabel: section.ariaLabel ?? '',
    columns: [columns.industryLabel, columns.functionLabel, columns.dosage]
      .filter(Boolean)
      .map((label: string) => ({label})),
    rows,
    className: 'application-detail-table',
  });
  const links = (section.links ?? [])
    .map((item: Dict) => `<a${attrs({href: item.href})}>${esc(item.label ?? '')} ›</a>`)
    .join('');
  return `<section${attrs({id: sectionId(section)})} class="wrap section content-grid"><div>${headingTag(
    section,
    'h2',
  )}${paragraph(section.intro)}${section.subheading ? `<h3>${esc(section.subheading)}</h3>` : ''}${table}<div class="pill-links">${links}</div></div></section>`;
}

export function renderDocumentTable(section: Section): string {
  const rows = (section.rows ?? []).map((row: Dict) => ({
    cells: [row.label ?? '', row.purpose ?? '', ''],
  }));
  const linkCells = (section.rows ?? []).flatMap((row: Dict, index: number) =>
    row.href ? [{row: index, cell: 2, label: row.linkLabel ?? 'Request ›', href: row.href}] : [],
  );
  return `<section${attrs({id: sectionId(section)})} class="pale-section"><div class="wrap section content-grid"><div>${headingTag(
    section,
    'h2',
  )}${paragraph(section.intro)}${renderTable({
    ariaLabel: section.ariaLabel ?? '',
    columns: [
      {label: section.columns?.documentLabel ?? 'Document'},
      {label: section.columns?.purposeLabel ?? 'Purpose'},
      {label: section.columns?.enquiryLabel ?? 'Enquiry'},
    ],
    rows,
    linkCells,
    className: 'document-table',
  })}</div></div></section>`;
}

export function renderIngredientGallery(section: Section): string {
  const images: Dict[] = section.images ?? [];
  const single = section.variant === 'single';
  const body = images
    .map((image, index) =>
      figure(
        {...(image.image ?? image), alt: image.alt ?? image.image?.alt, caption: image.caption ?? image.image?.caption},
        {id: image.id ?? `product-image-${index + 1}`, loading: 'lazy', width: image.width, height: image.height},
      ),
    )
    .join('');
  return `<section${attrs({id: sectionId(section)})} class="wrap section"><div class="section-heading">${headingTag(
    section,
    'h2',
  )}</div><div class="${cls('ingredient-gallery', single && 'product-gallery-single')}">${body}</div></section>`;
}

export function renderRelatedProducts(section: Section, ctx: RenderContext): string {
  const selected: ProductView[] = Array.isArray(section.products) && section.products.length
    ? section.products
    : (ctx.refs.products ?? []).slice(0, 4);
  const action = section.ctaLabel
    ? `<a class="text-link"${attrs({href: section.ctaHref})}>${esc(section.ctaLabel)}</a>`
    : '';
  return `<section class="wrap section"><div class="section-heading"><div>${headingTag(
    section,
    'h2',
  )}</div>${action}</div><div class="related-ingredients">${selected
    .map((product) => relatedCard(product, ctx.locale, section.viewLabel ?? 'View Details ›'))
    .join('')}</div></section>`;
}

export function renderAnchorNav(section: Section): string {
  const items = (section.items ?? [])
    .map((item: Dict) => `<a${attrs({href: item.href})}>${esc(item.label ?? '')}</a>`)
    .join('');
  return `<div class="wrap anchor-nav">${items}</div>`;
}

export function renderProductSummary(section: Section, ctx: RenderContext): string {
  const media = section.media;
  const caption = media?.caption ? `<figcaption>${esc(media.caption)}</figcaption>` : '';
  const shortcuts = (section.shortcuts ?? [])
    .map(
      (item: Dict) =>
        `<a${attrs({href: item.href, 'aria-label': item.ariaLabel})}>${renderImage(item.image, {
          loading: 'lazy',
          width: item.width ?? 120,
          height: item.height ?? 80,
        })}</a>`,
    )
    .join('');
  const galleryCta = section.galleryCta?.label
    ? `<a class="text-link" href="${esc(section.galleryCta.href ?? '')}">${esc(section.galleryCta.label)}</a>`
    : '';
  const facts = (section.facts ?? [])
    .map((fact: Dict) => {
      const value = fact.links?.length
        ? `<dd class="product-application-links">${fact.links
            .map((item: Dict) => `<a${attrs({href: item.href})}>${esc(item.label ?? '')}</a>`)
            .join('')}</dd>`
        : `<dd>${esc(fact.value ?? '')}</dd>`;
      return `<div><dt>${esc(fact.label ?? '')}</dt>${value}</div>`;
    })
    .join('');
  return `<div class="product-summary-grid"><div class="product-summary-media"><figure class="product-main-image">${renderImage(
    media,
    {width: media?.width ?? 600, height: media?.height ?? 400},
  )}${caption}</figure>${shortcuts || galleryCta ? `<div class="product-gallery-shortcuts">${shortcuts}${galleryCta}</div>` : ''}</div><div class="product-summary-copy"><p class="product-brand-label">${esc(
    section.brandLabel ?? '',
  )}</p><h1 class="product-title">${esc(section.heading ?? '')}<span class="product-full-name">${esc(
    section.fullName ?? '',
  )}</span></h1><span class="product-identity-tag">${esc(section.identityTag ?? '')}</span><p class="product-summary-focus">${esc(
    section.focus ?? '',
  )}</p><dl class="product-selection-facts">${facts}</dl><div class="product-summary-actions">${cta(
    section,
    'primaryCta',
  )}${section.secondaryCta?.label ? `<a class="product-specification-link" href="${esc(section.secondaryCta.href ?? '')}">${esc(
    section.secondaryCta.label,
  )}</a>` : ''}</div></div></div>`;
}

/* ------------------------------------------------------------------ */
/* Product grids                                                       */
/* ------------------------------------------------------------------ */

export function renderProductGrid(section: Section, ctx: RenderContext): string {
  if (section.variant === 'catalog') return renderCatalog(section, ctx);
  const products: ProductView[] = Array.isArray(section.products) && section.products.length
    ? section.products
    : (ctx.refs.products ?? []).slice(0, section.limit ?? 6);
  if (section.variant === 'homeFeatured') {
    return `<div class="home-product-grid featured-four">${products
      .map((product) => homeProductCard(product, ctx.locale))
      .join('')}</div>`;
  }
  return `<div class="product-grid">${products
    .map((product) =>
      productCard(product, ctx.locale, {metaLabel: section.metaLabel, ctaLabel: section.cardCtaLabel}),
    )
    .join('')}</div>`;
}

function renderCatalog(section: Section, ctx: RenderContext): string {
  const products: ProductView[] = Array.isArray(section.products) && section.products.length
    ? section.products
    : ctx.refs.products ?? [];
  const directory: Dict = section.directory ?? {};
  const items: Dict[] = directory.items ?? [];
  const links = items.map((item) => ({label: item.label, href: item.href, badge: '›'}));
  const filters = section.filters ?? {};
  const apps = (filters.options ?? section.applicationOptions ?? []) as Dict[];
  const options = [`<option value="">${esc(filters.allApplicationsLabel ?? '')}</option>`]
    .concat(apps.map((item: Dict) => `<option${attrs({value: item.value})}>${esc(item.label ?? '')}</option>`))
    .join('');
  const cards = products
    .map((product) =>
      catalogCard(product, ctx.locale, {view: section.viewLabel, enquiry: section.cardCtaLabel}),
    )
    .join('');
  const sidebar = section.sidebar ?? {};
  return `<section class="section wrap catalog-layout"><details class="product-directory-mobile"><summary>${esc(
    directory.mobileSummary ?? '',
  )}</summary>${rangeLinks(links, 'range-links', 'nav', directory.ariaLabel)}</details><aside class="range-sidebar">${headingTag(
    {heading: directory.heading},
    'h2',
  )}${rangeLinks(links)}<div class="sidebar-contact">${headingTag({heading: sidebar.heading}, 'h3')}${paragraph(
    sidebar.body,
  )}<a class="button" href="${esc(sidebar.ctaHref ?? '')}">${esc(sidebar.ctaLabel ?? '')}</a><a class="sidebar-email" href="mailto:${esc(
    sidebar.email ?? '',
  )}">${esc(sidebar.email ?? '')}</a></div></aside><div class="catalog-main"><div class="catalog-title">${headingTag(
    section,
    'h2',
  )}<span id="result-count" role="status">${esc(section.resultCountLabel ?? '')}</span></div><div class="filter-bar"><label class="search-label"><span>${esc(
    filters.searchLabel ?? '',
  )}</span><input id="product-search" type="search" placeholder="${esc(filters.searchPlaceholder ?? '')}"></label><label><span>${esc(
    filters.applicationLabel ?? '',
  )}</span><select id="application-filter">${options}</select></label><button class="reset-filter" type="button">${esc(
    filters.resetLabel ?? '',
  )}</button></div><div class="catalog-product-list">${cards}</div><div id="empty-results" class="empty" hidden>${headingTag(
    {heading: section.emptyTitle},
    'h2',
  )}${paragraph(section.emptyBody)}<button class="button reset-filter">${esc(
    section.emptyCta ?? '',
  )}</button></div></div></section>`;}

export function renderSidebarContact(section: Section): string {
  if (section.variant === 'compact') {
    return `<div class="sidebar-contact sidebar-contact-compact"><a class="button" href="${esc(
      section.ctaHref ?? '',
    )}">${esc(section.ctaLabel ?? '')}</a></div>`;
  }
  return `<div class="sidebar-contact">${headingTag(section, 'h3')}${paragraph(section.body)}<a class="button" href="${esc(
    section.ctaHref ?? '',
  )}">${esc(section.ctaLabel ?? '')}</a>${section.email ? `<a class="sidebar-email" href="mailto:${esc(section.email)}">${esc(section.email)}</a>` : ''}</div>`;
}
