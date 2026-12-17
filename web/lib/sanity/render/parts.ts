import {attrs, cls, esc, renderImage} from './html';
import type {Dict, RenderContext, SanityImage, Section} from './types';

/* ------------------------------------------------------------------ */
/* Text and heading helpers                                            */
/* ------------------------------------------------------------------ */

export function lineText(section: Dict, key: 'heading' | 'subheading' = 'heading'): string {
  const lines = section[`${key}Lines`];
  if (Array.isArray(lines) && lines.length) return lines.map((line: string) => esc(line)).join('<br>');
  return esc(section[key] ?? '');
}

export function hasLines(section: Dict, key: 'heading' | 'subheading' = 'heading'): boolean {
  return Array.isArray(section[`${key}Lines`]) && section[`${key}Lines`].length > 0;
}

export function paragraph(value: unknown, className?: string): string {
  if (!value) return '';
  return `<p${attrs({class: className})}>${esc(value)}</p>`;
}

export function headingTag(section: Dict, tag = 'h2'): string {
  if (!section.heading && !hasLines(section)) return '';
  return `<${tag}>${lineText(section)}</${tag}>`;
}

export function sectionHeading(section: Dict, action = '', wrapper = true): string {
  const head = headingTag(section, 'h2') + action;
  if (!head) return '';
  return wrapper ? `<div class="section-heading">${head}</div>` : head;
}

export function cta(section: Dict, key = 'cta', className = 'button'): string {
  const value = section[key];
  if (!value?.label) return '';
  return `<a${attrs({class: className, href: value.href})}>${esc(value.label)}</a>`;
}

export function link(label: unknown, href: unknown, className?: string): string {
  if (!label || !href) return '';
  return `<a${attrs({class: className, href})}>${esc(label)}</a>`;
}

/* ------------------------------------------------------------------ */
/* Breadcrumbs                                                         */
/* ------------------------------------------------------------------ */

export type Crumb = {label?: string; href?: string};

/** `Home / Something` — the last item is plain text when it has no href. */
export function breadcrumbs(items: Crumb[] | undefined): string {
  if (!items?.length) return '';
  const parts: string[] = [];
  items.forEach((item, index) => {
    if (index) parts.push('<span>/</span>');
    if (item.href) parts.push(`<a href="${esc(item.href)}">${esc(item.label ?? '')}</a>`);
    else parts.push(esc(item.label ?? ''));
  });
  return `<div class="wrap breadcrumbs">${parts.join('')}</div>`;
}

/* ------------------------------------------------------------------ */
/* Images and placeholders                                             */
/* ------------------------------------------------------------------ */

export function figure(
  image: SanityImage | undefined,
  options: {figureClass?: string; id?: string; loading?: 'lazy' | 'eager'; width?: number; height?: number} = {},
): string {
  if (!image) return '';
  const caption = image.caption ? `<figcaption>${esc(image.caption)}</figcaption>` : '';
  return `<figure${attrs({id: options.id, class: options.figureClass})}>${renderImage(image, {
    loading: options.loading ?? 'lazy',
    width: options.width,
    height: options.height,
  })}${caption}</figure>`;
}

export type Placeholder = {
  file?: string;
  alt?: string;
  ariaLabel?: string;
  title?: string;
  description?: string;
  note?: string;
};

export function imageSlot(placeholder: Placeholder | undefined): string {
  if (!placeholder) return '';
  const label = placeholder.ariaLabel ?? `${placeholder.title ?? ''} image placeholder; photograph to be supplied`;
  return `<div class="application-image-slot"${attrs({
    'data-image-slot': placeholder.file,
    // Verbatim alt from the reference slot markup; the client slot component
    // swaps the placeholder for an <img> and needs it for accessible text.
    'data-alt': placeholder.alt,
  })}><div class="scene-placeholder" role="img" aria-label="${esc(
    label,
  )}"><svg viewBox="0 0 64 48" width="52" height="39" aria-hidden="true" focusable="false"><rect x="2" y="2" width="60" height="44" rx="3" fill="none" stroke="currentColor" stroke-width="1.5"></rect><circle cx="45" cy="15" r="5" fill="none" stroke="currentColor" stroke-width="1.5"></circle><path d="M3 37l16-17 15 16 8-8 19 16" fill="none" stroke="currentColor" stroke-width="1.5"></path></svg><span class="scene-placeholder-title">${esc(
    placeholder.title ?? '',
  )}</span><span class="scene-placeholder-description">${esc(placeholder.description ?? '')}</span><span class="scene-placeholder-note">${esc(
    placeholder.note ?? 'Image to be supplied',
  )}</span></div></div>`;
}

/* ------------------------------------------------------------------ */
/* Product cards                                                       */
/* ------------------------------------------------------------------ */

export type ProductView = Dict & {
  title?: string;
  url?: string;
  identityTag?: string;
  fullLabel?: string;
  form?: string;
  focus?: string;
  applications?: string;
  applicationText?: string;
  image?: SanityImage;
  imageCaption?: string;
  metaLabel?: string;
};

export function productHref(product: ProductView, locale: string): string {
  const slug = product.slug?.current ?? product.slug ?? '';
  return product.url ?? `${locale === 'en' ? '' : `/${locale}`}/products/${slug}`;
}

/** `article.home-product` used by the homepage featured grid. */
export function homeProductCard(product: ProductView, locale: string, viewLabel = 'View Details ›'): string {
  const href = productHref(product, locale);
  return `<article class="home-product"><a class="home-product-photo" href="${esc(href)}">${renderImage(product.image, {
    loading: 'lazy',
  })}<span class="catalog-image-note">${esc(product.imageCaption ?? '')}</span></a><div class="home-product-copy"><span class="product-number">${esc(
    product.identityTag ?? '',
  )}</span><h3><a href="${esc(href)}">${esc(product.title ?? '')}</a></h3><p>${esc(product.fullLabel ?? '')}</p><a class="text-link" href="${esc(
    href,
  )}">${esc(viewLabel)}</a></div></article>`;
}

/** `article.product-card` used by application pages. */
export function productCard(product: ProductView, locale: string, options: {ctaLabel?: string; metaLabel?: string} = {}): string {
  const href = productHref(product, locale);
  const search = product.catalog?.searchText ?? '';
  const apps = (product.applicationKeys ?? []).join(' ');
  return `<article class="product-card" data-search="${esc(search)}" data-apps="${esc(apps)}" data-product=""><a aria-hidden="true" href="${esc(
    href,
  )}"><div class="product-visual">${renderImage(product.image, {loading: 'lazy'})}<span class="image-caption">${esc(
    product.imageCaption ?? '',
  )}</span></div></a><div class="card-meta"><span>${esc(product.identityTag ?? '')}</span><span>${esc(
    options.metaLabel ?? product.metaLabel ?? '',
  )}</span></div><h3><a href="${esc(href)}">${esc(product.title ?? '')}<span>›</span></a></h3><p>${esc(
    product.fullLabel ?? '',
  )}</p><div class="card-foot">${esc(product.focus ?? '')}</div></article>`;
}

/** `article.catalog-product` used by the products index. */
export function catalogCard(product: ProductView, locale: string, labels: {view?: string; enquiry?: string} = {}): string {
  const href = productHref(product, locale);
  const search = product.catalog?.searchText ?? '';
  const apps = (product.applicationKeys ?? []).join(' ');
  return `<article class="catalog-product" data-search="${esc(search)}" data-apps="${esc(apps)}" data-product=""><figure class="product-catalog-photo"><a class="catalog-thumb" aria-label="${esc(
    product.viewAriaLabel ?? product.catalog?.viewAriaLabel ?? `View ${product.title ?? ''}`,
  )}" href="${esc(href)}">${renderImage(product.image, {loading: 'lazy'})}</a><figcaption>${esc(    product.imageCaption ?? '',
  )}</figcaption></figure><div class="product-catalog-identity"><div class="product-catalog-name"><h2><a href="${esc(href)}">${esc(
    product.title ?? '',
  )}</a></h2><span class="product-identity-tag">${esc(product.identityTag ?? '')}</span></div><p class="product-full-label">${esc(
    product.fullLabel ?? '',
  )}</p></div><div class="product-catalog-attributes"><p><strong>${esc(product.formLabel ?? product.catalog?.formLabel ?? 'Form')}</strong>${esc(
    product.form ?? '',
  )}</p><p><strong>${esc(product.applicationsLabel ?? product.catalog?.applicationsLabel ?? 'Applications')}</strong>${esc(
    product.applicationText ?? '',
  )}</p><p class="product-catalog-focus">${esc(product.focus ?? '')}</p></div><div class="product-catalog-actions"><a class="text-link" href="${esc(
    href,
  )}">${esc(labels.view ?? 'View Details ›')}</a><a class="button" href="${esc(
    product.contactHref ?? product.catalog?.contactHref ?? `/contact?product=${product.slug?.current ?? ''}`,
  )}">${esc(labels.enquiry ?? 'Send Enquiry')}</a></div></article>`;
}

/** `article.related-ingredient` used by product category pages. */
export function relatedCard(product: ProductView, locale: string, viewLabel = 'View Details ›'): string {
  const href = productHref(product, locale);
  return `<article class="related-ingredient"><h3><a href="${esc(href)}">${esc(product.title ?? '')}</a></h3><p>${esc(
    product.fullLabel ?? '',
  )}</p><span>${esc(product.identityTag ?? '')}</span><a href="${esc(href)}">${esc(viewLabel)}</a></article>`;
}

/* ------------------------------------------------------------------ */
/* Product family menu                                                 */
/* ------------------------------------------------------------------ */

export function familyMenuNav(section: Section): string {
  const items: Dict[] = section.items ?? [];
  const active = section.activeKey ?? '';
  const body = items
    .map((item) => {
      const label = item.labelOverride ?? item.label ?? '';
      const children: Dict[] = item.children ?? [];
      if (item.display === 'direct' || children.length === 0) {
        const slug = String(item.href ?? '').split('/').filter(Boolean).pop();
        return `<a class="product-family-direct"${attrs({
          'aria-label': item.ariaLabel,
          title: item.title,
          'aria-current': active && slug === active ? 'page' : undefined,
          href: item.href,
        })}><span>${esc(label)}</span><span aria-hidden="true">›</span></a>`;
      }
      const links = children
        .map((child) => {
          const childSlug = String(child.href ?? '').split('/').filter(Boolean).pop();
          return `<a${attrs({
            href: child.href,
            'aria-current': active && childSlug === active ? 'page' : undefined,
          })}>${esc(child.labelOverride ?? child.label ?? '')}<span>›</span></a>`;
        })
        .join('');
      const current =
        active &&
        (item.activeKey === active ||
          item.key === active ||
          children.some((child) => String(child.href ?? '').split('/').filter(Boolean).pop() === active));
      return `<details${attrs({
        class: cls('product-family-group', current && 'is-current'),
        'data-product-family': item.familyKey,
        open: current || item.open ? true : undefined,
      })}><summary><span class="product-family-label">${esc(
        label,
      )}</span><span class="product-family-count" aria-label="${esc(item.countAriaLabel ?? `${children.length} products`)}">${children.length}</span></summary><div class="product-family-links">${links}</div></details>`;
    })
    .join('');
  return `<nav class="product-family-menu" aria-label="${esc(section.ariaLabel ?? 'Food emulsifier families')}">${body}</nav>`;
}

export function rangeLinks(
  items: Array<{label?: string; href?: string; badge?: string}>,
  className = 'range-links',
  tag = 'div',
  ariaLabel?: string,
): string {
  const body = items
    .map(
      (item) =>
        `<a${attrs({href: item.href})}>${esc(item.label ?? '')}<span>${esc(item.badge ?? '›')}</span></a>`,
    )
    .join('');
  return `<${tag}${attrs({class: className, 'aria-label': ariaLabel})}>${body}</${tag}>`;
}

export function localePrefix(locale: string): string {
  return locale === 'en' ? '' : `/${locale}`;
}

export function contextProduct(ctx: RenderContext, slug: string): ProductView | undefined {
  return (ctx.refs.products ?? []).find((item: Dict) => item.slug?.current === slug || item._id === slug);
}

export function contextPosts(ctx: RenderContext): Dict[] {
  return ctx.refs.posts ?? [];
}

export function contextFamilies(ctx: RenderContext): Dict[] {
  return ctx.refs.families ?? [];
}

export function contextSite(ctx: RenderContext): Dict {
  return ctx.refs.site ?? {};
}
