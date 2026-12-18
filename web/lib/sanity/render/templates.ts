import {attrs, esc, renderPortable} from './html';
import type {Dict, RenderContext, RenderBundle, Section} from './types';
import {breadcrumbs, cta, familyMenuNav, headingTag, imageSlot, paragraph, productHref} from './parts';
import * as S from './sections';

function byType(sections: Section[], type: string): Section | undefined {
  return sections.find((section) => section._type === type);
}

function allByType(sections: Section[], type: string): Section[] {
  return sections.filter((section) => section._type === type);
}

/* ------------------------------------------------------------------ */
/* Home                                                                */
/* ------------------------------------------------------------------ */

export function renderHome(doc: Dict, ctx: RenderContext): string {
  const sections: Section[] = doc.sections ?? [];
  const output: string[] = [];
  for (const section of sections) {
    switch (section._type) {
      case 'hero':
        output.push(S.renderHero(section));
        break;
      case 'buyerStrip':
        output.push(S.renderBuyerStrip(section));
        break;
      case 'splitImageText':
        output.push(S.renderSplitImageText(section));
        break;
      case 'productGrid': {
        const range = byType(sections, 'productRangeIndex');
        output.push(S.renderHomeProductSection(section, ctx, range));
        break;
      }
      case 'productRangeIndex':
        // Rendered inside the preceding productGrid section wrapper.
        break;
      case 'technicalPanel':
        output.push(S.renderTechnicalPanel(section));
        break;
      case 'applicationShowcase':
        output.push(S.renderHomeApplications(section));
        break;
      case 'documentBand':
        output.push(S.renderDocumentBand(section));
        break;
      case 'faqAccordion':
        output.push(S.renderFaqAccordion(section));
        break;
      case 'blogTeaser':
        output.push(S.renderBlogTeaser(section, ctx));
        break;
      default:
        output.push(renderGenericSection(section, ctx));
    }
  }
  return output.join('');
}

/* ------------------------------------------------------------------ */
/* Generic page templates                                              */
/* ------------------------------------------------------------------ */

export function renderGenericSection(section: Section, ctx: RenderContext): string {
  switch (section._type) {
    case 'pageHeader':
      return S.renderPageHeader(section);
    case 'splitImageText':
      return S.renderSplitImageText(section);
    case 'gallery':
      return S.renderGallery(section);
    case 'richText':
      return S.renderRichText(section);
    case 'applicationPoints':
      return `<section class="wrap section">${S.renderApplicationPointsBare(section)}</section>`;
    case 'documentList':
      return S.renderDocumentList(section);
    case 'applicationGrid':
      return S.renderApplicationGrid(section);
    case 'productGrid':
      return S.renderProductGrid(section, ctx);
    case 'faqAccordion':
      return S.renderFaqAccordion(section);
    case 'relatedProducts':
      return S.renderRelatedProducts(section, ctx);
    case 'ctaBanner':
      return `<section class="section wrap">${headingTag(section, 'h2')}${paragraph(section.subheading)}${cta(section)}</section>`;
    default:
      return '';
  }
}

export function renderPage(doc: Dict, ctx: RenderContext): string {
  const sections: Section[] = doc.sections ?? [];
  return sections.map((section) => renderGenericSection(section, ctx)).join('');
}

/* ------------------------------------------------------------------ */
/* Products index                                                      */
/* ------------------------------------------------------------------ */

export function renderProductsIndex(doc: Dict, ctx: RenderContext): string {
  return renderPage(doc, ctx);
}

/* ------------------------------------------------------------------ */
/* Product category                                                    */
/* ------------------------------------------------------------------ */

export function renderProductCategory(doc: Dict, ctx: RenderContext): string {
  const sections: Section[] = doc.sections ?? [];
  const menu = byType(sections, 'familyMenu');
  const contact = byType(sections, 'sidebarContact');
  const summary = byType(sections, 'productSummaryGrid');
  const output: string[] = [];

  if (doc.breadcrumbs) output.push(breadcrumbs(doc.breadcrumbs));

  const mobile = menu
    ? `<details class="product-directory-mobile"><summary>${esc(menu.summaryLabel ?? 'Product Directory')}</summary>${familyMenuNav(
        menu,
      )}</details>`
    : '';
  const aside = `<aside class="range-sidebar">${headingTag({heading: menu?.heading}, 'h2')}${menu ? familyMenuNav(menu) : ''}${
    contact ? S.renderSidebarContact(contact) : ''
  }</aside>`;
  const main = summary ? S.renderProductSummary(summary, ctx) : '';
  output.push(`<section class="wrap product-layout">${mobile}${aside}<div class="product-detail-main">${main}</div></section>`);

  for (const section of sections) {
    switch (section._type) {
      case 'familyMenu':
      case 'rangeSidebar':
      case 'sidebarContact':
      case 'productSummaryGrid':
      case 'productSelectionFacts':
        break;
      case 'anchorNav':
        output.push(S.renderAnchorNav(section));
        break;
      case 'richText':
        output.push(S.renderRichText(section));
        break;
      case 'specGroups':
        output.push(S.renderSpecGroups(section));
        break;
      case 'applicationTable':
        output.push(S.renderApplicationTable(section));
        break;
      case 'documentTable':
        output.push(S.renderDocumentTable(section));
        break;
      case 'ingredientGallery':
        output.push(S.renderIngredientGallery(section));
        break;
      case 'faqAccordion':
        output.push(
          `<section${attrs({id: section.anchorId?.current ?? section.anchorId})} class="pale-section"><div class="wrap section content-grid">${headingTag(
            section,
            'h2',
          )}${(section.items ?? [])
            .map((item: Dict) => `<details><summary>${esc(item.question ?? '')}</summary>${paragraph(item.answer)}</details>`)
            .join('')}</div></section>`,
        );
        break;
      case 'relatedProducts':
        output.push(S.renderRelatedProducts(section, ctx));
        break;
      default:
        output.push(renderGenericSection(section, ctx));
    }
  }

  return output.join('');
}

/* ------------------------------------------------------------------ */
/* Application detail                                                  */
/* ------------------------------------------------------------------ */

export function renderApplication(doc: Dict, ctx: RenderContext): string {
  const sections: Section[] = doc.sections ?? [];
  const hero = byType(sections, 'applicationHero');
  const points = byType(sections, 'applicationPoints');
  const selection = byType(sections, 'applicationSelection');
  const brief = byType(sections, 'briefPanel');
  const grid = byType(sections, 'productGrid');
  const numbers = byType(sections, 'numberRow');
  const output: string[] = [];

  if (hero) output.push(S.renderApplicationHero(hero));
  if (points || selection || brief) {
    output.push(
      `<section class="section wrap">${points ? S.renderApplicationPointsBare(points) : ''}${
        selection ? S.renderApplicationSelectionBare(selection) : ''
      }${brief ? S.renderBriefPanelBare(brief) : ''}</section>`,
    );
  }
  if (grid) {
    const sub = grid.subheadingLines?.length
      ? grid.subheadingLines.map((line: string) => esc(line)).join('<br>')
      : esc(grid.subheading ?? '');
    output.push(
      `<section class="pale-section"><div class="wrap section"><div class="section-heading"><div>${headingTag(
        {heading: grid.title},
        'h2',
      )}</div>${sub ? `<p>${sub}</p>` : ''}</div>${S.renderProductGrid({...grid, variant: 'cards'}, ctx)}</div></section>`,
    );
  }
  if (numbers) output.push(S.renderNumberRows(numbers));
  return output.join('');
}

/* ------------------------------------------------------------------ */
/* Blog index                                                          */
/* ------------------------------------------------------------------ */

export function renderBlogIndex(doc: Dict, ctx: RenderContext): string {
  const sections: Section[] = doc.sections ?? [];
  const header = byType(sections, 'pageHeader');
  const sidebar = byType(sections, 'blogSidebar');
  const categories = byType(sections, 'blogCategories');
  const list = byType(sections, 'blogList');
  const posts: Dict[] = ctx.refs.posts ?? [];
  const output: string[] = [];

  if (header) output.push(S.renderPageHeader(header));

  const counts = new Map<string, number>();
  for (const post of posts) {
    const key = String(post.categoryKey ?? '');
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const buttons = (categories?.items ?? [])
    .map((item: Dict, index: number) => {
      const count = item.categoryKey === 'all' ? posts.length : counts.get(item.categoryKey) ?? 0;
      return `<button type="button" aria-pressed="${index === 0 ? 'true' : 'false'}">${esc(item.label ?? '')}<span>${count}</span></button>`;
    })
    .join('');
  const categoryBlock = categories
    ? `<div class="blog-categories"${attrs({'aria-label': categories.ariaLabel, role: 'group'})}>${buttons}</div>`
    : '';
  const contact = sidebar?.sidebarContact;
  const contactBlock = contact
    ? `<div class="sidebar-contact">${headingTag({heading: contact.heading}, 'h3')}${paragraph(
        contact.body,
      )}<a class="button" href="${esc(contact.ctaHref ?? '')}">${esc(contact.ctaLabel ?? '')}</a></div>`
    : '';
  const aside = sidebar
    ? `<aside class="blog-sidebar">${headingTag(sidebar, 'h2')}${categoryBlock}${contactBlock}</aside>`
    : `<aside class="blog-sidebar">${categoryBlock}</aside>`;

  const items = posts
    .map(
      (post) =>
        `<article class="blog-list-item"><p class="article-meta">${esc(post.categoryLabel ?? '')} ·<time>${esc(
          post.dateLabel ?? '',
        )}</time></p><h2><a href="${esc(post.href ?? '')}">${esc(post.title ?? '')}</a></h2>${paragraph(
          post.excerpt,
        )}<a class="text-link" href="${esc(post.href ?? '')}">${esc(list?.readMoreLabel ?? 'Read Article ›')}</a></article>`,
    )
    .join('');
  const listBlock = list
    ? `<div class="catalog-title">${headingTag({heading: list.title}, 'h2')}<span id="blog-count" role="status">${esc(
        list.countLabel ?? '',
      )}</span></div><div class="blog-list">${items}</div><div id="blog-empty" class="empty" hidden>${headingTag(
        {heading: list.emptyTitle},
        'h2',
      )}${paragraph(list.emptyBody)}<button class="button" type="button" aria-pressed="false">${esc(list.emptyCta?.label ?? '')}</button></div>`
    : '';
  output.push(`<section class="wrap section blog-layout">${aside}<div>${listBlock}</div></section>`);

  for (const section of sections) {
    if (['pageHeader', 'blogLayout', 'blogSidebar', 'blogCategories', 'blogList'].includes(section._type)) continue;
    output.push(renderGenericSection(section, ctx));
  }
  return output.join('');
}

/* ------------------------------------------------------------------ */
/* Blog post                                                           */
/* ------------------------------------------------------------------ */

export function renderBlogPost(doc: Dict, ctx: RenderContext): string {
  const body: Dict[] = doc.body ?? [];
  let sectionIndex = 0;
  const sections: string[] = [];
  const contents: string[] = [];
  let current: string[] = [];

  const flush = () => {
    if (!current.length) return;
    sections.push(`<section id="section-${sectionIndex}">${current.join('')}</section>`);
    current = [];
  };

  for (const block of body) {
    if (block._type !== 'block') continue;
    if (block.style === 'h2') {
      flush();
      sectionIndex += 1;
      const text = (block.children ?? []).map((child: Dict) => child.text).join('');
      contents.push(`<a href="#section-${sectionIndex}">${esc(text)}</a>`);
      current.push(`<h2>${esc(text)}</h2>`);
    } else {
      const {html} = renderPortable([block]);
      current.push(html);
    }
  }
  flush();

  const crumbs = doc.breadcrumbs ? breadcrumbs(doc.breadcrumbs) : '';
  const meta = `<p class="article-meta">${esc(doc.categoryLabel ?? '')} ·<time>${esc(doc.dateLabel ?? '')}</time></p>`;
  const contentsNav = contents.length
    ? `<nav class="article-contents" aria-label="${esc(doc.articleContents?.ariaLabel ?? 'Article contents')}"><strong>${esc(
        doc.articleContents?.heading ?? 'In this article',
      )}</strong>${contents.join('')}</nav>`
    : '';
  const next = doc.articleNext
    ? `<div class="article-next"><a class="text-link" href="${esc(doc.articleNext.backHref ?? '')}">${esc(
        doc.articleNext.backLabel ?? '',
      )}</a><a class="button" href="${esc(doc.articleNext.ctaHref ?? '')}">${esc(doc.articleNext.ctaLabel ?? '')}</a></div>`
    : '';

  const sidebar = doc.articleSidebar;
  const relatedProducts: Dict[] = ctx.refs.products ?? [];
  const morePosts: Dict[] = ctx.refs.posts ?? [];
  const sidebarHtml = sidebar
    ? `<aside class="article-sidebar">${headingTag(
        {heading: sidebar.relatedProductsHeading},
        'h2',
      )}${(sidebar.relatedProducts ?? relatedProducts)
        .map((product: Dict) => {
          const item = typeof product === 'string' ? relatedProducts.find((candidate) => candidate._id === product) : product;
          if (!item) return '';
          return `<a class="article-product" href="${esc(item.href ?? '')}"><strong>${esc(
            item.title ?? '',
          )}</strong><span>${esc(item.fullLabel ?? item.catalog?.fullLabel ?? '')}</span></a>`;
        })
        .join('')}${headingTag({heading: sidebar.relatedApplicationHeading}, 'h2')}${
        sidebar.relatedApplication
          ? `<a href="${esc(sidebar.relatedApplicationHref ?? '')}">${esc(sidebar.relatedApplication)}</a>`
          : ''
      }${headingTag({heading: sidebar.moreArticlesHeading}, 'h2')}${(sidebar.moreArticles ?? morePosts.slice(0, 2))
        .map((post: Dict) => {
          const item = typeof post === 'string' ? morePosts.find((candidate) => candidate._id === post) : post;
          if (!item) return '';
          return `<a class="article-product" href="${esc(item.href ?? '')}">${esc(item.title ?? '')}</a>`;
        })
        .join('')}</aside>`
    : '';

  return `${crumbs}<section class="wrap section article-layout"><article class="article-body">${meta}${headingTag(
    {heading: doc.title},
    'h1',
  )}${paragraph(doc.excerpt, 'article-lead')}${contentsNav}${sections.join('')}${next}</article>${sidebarHtml}</section>`;
}

/* ------------------------------------------------------------------ */
/* Contact                                                             */
/* ------------------------------------------------------------------ */

export function renderContact(doc: Dict, ctx: RenderContext): string {
  const sections: Section[] = doc.sections ?? [];
  const header = byType(sections, 'pageHeader');
  const grid = byType(sections, 'contactGrid');
  const output: string[] = [];
  if (header) output.push(S.renderPageHeader(header));
  if (!grid) return output.join('');

  const aside = grid.aside ?? {};
  const channels = (aside.channels ?? [])
    .map((channel: Dict) => {
      const label = channel.type === 'email' && channel.emailDisplay ? channel.emailDisplay : channel.label ?? channel.value;
      return `<a href="${esc(channel.href ?? '')}">${esc(label ?? '')}</a>`;
    })
    .join('');
  const addressLines: string[] = aside.addressLines ?? String(aside.address ?? '').split('\n');
  const address = `<address>${addressLines.map((line: string) => esc(line)).join('<br>')}</address>`;
  const social = `<div class="social-block" data-social-links="${esc(aside.socialDataKey ?? 'contact')}"></div>`;
  const asideHtml = `<aside class="contact-aside">${headingTag(
    {heading: aside.heading},
    'h2',
  )}${channels}${address}${social}${aside.smallNote ? `<p class="small-note">${esc(aside.smallNote)}</p>` : ''}</aside>`;

  const form = grid.form ?? {};
  const fields: Dict[] = form.fieldDefinitions ?? [];
  const options: Dict = {
    products: form.productOptions ?? [],
    requests: form.requestOptions ?? [],
    applications: form.applicationOptions ?? [],
  };
  const fieldHtml = fields
    .map((field: Dict) => {
      const key = field.key ?? '';
      if (key === 'consent') {
        return `<label class="consent full"><input type="checkbox" name="consent" required><span>${esc(
          form.consentBefore ?? '',
        )}<a class="text-link" href="${esc(form.consentHref ?? '/privacy')}">${esc(
          form.consentLinkLabel ?? '',
        )}</a>${esc(form.consentAfter ?? '')}</span></label>`;
      }
      const fullClass = field.full ? 'full' : '';
      const label = `<span>${esc(field.label ?? '')}</span>`;
      const controlAttrs = {
        name: key,
        required: field.required ? true : undefined,
        autocomplete: field.autocomplete,
        maxlength: field.maxlength,
        tabindex: field.tabindex,
      };
      let control = '';
      if (field.type === 'select') {
        const list: Dict[] = options[field.optionsKey ?? ''] ?? [];
        const empty = field.emptyOption ? `<option value="">${esc(form.emptyOptionLabel ?? '')}</option>` : '';
        control = `<select${attrs(controlAttrs)}>${empty}${list
          .map((item: Dict) => `<option${attrs({value: item.value})}>${esc(item.label ?? '')}</option>`)
          .join('')}</select>`;
      } else if (field.type === 'textarea') {
        control = `<textarea${attrs({...controlAttrs, placeholder: field.placeholder, rows: field.rows})}></textarea>`;
      } else {
        control = `<input${attrs({
          ...controlAttrs,
          type: field.type === 'email' ? 'email' : undefined,
          placeholder: field.placeholder,
        })}>`;
      }
      return `<label${attrs({class: fullClass || undefined})}>${label}${control}</label>`;
    })
    .join('');

  const submit = `<div class="full"><div class="form-actions"><button class="button" type="submit" disabled>${esc(
    form.submitLabel ?? '',
  )}${form.submitArrow === false ? '' : '<span>›</span>'}</button><span class="form-note">${esc(
    form.formNote ?? '',
  )}</span></div></div>`;
  // Visually hidden with a clip rect instead of an off-screen offset: a
  // negative left offset still extends the scrollable area under dir="rtl".
  const honeypot = `<div class="full" aria-hidden="true" style="position:absolute;width:1px;height:1px;margin:-1px;padding:0;border:0;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap"><label>${esc(
    form.honeypotLabel ?? 'Website',
  )}<input name="website" tabindex="-1" autocomplete="off" maxlength="200"></label></div>`;
  const status = `<div class="full"><div id="${esc(form.statusId ?? 'enquiry-status')}" class="form-feedback" role="status" aria-live="polite" hidden></div></div>`;
  const formHtml = `<form id="enquiry-form" action="/api/enquiry" method="post"><div class="form-grid">${fieldHtml}${submit}</div>${honeypot}${status}</form>`;

  output.push(`<section class="wrap section contact-grid">${asideHtml}<div>${formHtml}</div></section>`);
  return output.join('');
}

/* ------------------------------------------------------------------ */
/* Dispatch                                                            */
/* ------------------------------------------------------------------ */

export function renderTemplate(bundle: RenderBundle, ctx: RenderContext): string {
  const doc = bundle.doc ?? {};
  if (doc._type === 'productCategory') return renderProductCategory(doc, ctx);
  if (doc._type === 'blogPost') return renderBlogPost(doc, ctx);
  if (doc.pageType === 'home') return renderHome(doc, ctx);
  if (doc.pageType === 'application') return renderApplication(doc, ctx);
  if (doc.pageType === 'blogIndex') return renderBlogIndex(doc, ctx);
  if (doc.pageType === 'contact') return renderContact(doc, ctx);
  return renderPage(doc, ctx);
}
