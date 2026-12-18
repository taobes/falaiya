import type {Dict, SanityImage, Section} from './types';

const ESCAPES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function esc(value: unknown): string {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ESCAPES[char]);
}

/** Serialise attributes, skipping null/undefined/false values. */
export function attrs(record: Dict): string {
  const parts: string[] = [];
  for (const [name, value] of Object.entries(record)) {
    if (value === undefined || value === null || value === false || value === '') continue;
    if (value === true) {
      parts.push(name);
      continue;
    }
    parts.push(`${name}="${esc(value)}"`);
  }
  return parts.length ? ` ${parts.join(' ')}` : '';
}

export function cls(...values: Array<string | false | null | undefined>): string {
  return values.filter(Boolean).join(' ');
}

/**
 * Fixtures store local assets as `local:/assets/x.webp`; a real project stores
 * a Sanity asset ref, which the URL builder resolves.
 */
export function imageUrl(image: SanityImage | undefined, width?: number, height?: number): string {
  const ref = image?.asset?._ref ?? '';
  if (ref.startsWith('local:')) return ref.slice('local:'.length);
  if (!ref) return '';
  const projectId = process.env.SANITY_PROJECT_ID || 'placeholder';
  const dataset = process.env.SANITY_DATASET || 'production';
  // Real refs look like image-<sha1>-<width>x<height>-<format>; the CDN path
  // keeps the hash, so the URL is /images/<project>/<dataset>/<hash>-<size>.<format>.
  const match = /^image-([A-Za-z0-9]+)-(\d+)x(\d+)-([A-Za-z0-9]+)$/.exec(ref);
  const assetPath = match ? `${match[1]}-${match[2]}x${match[3]}.${match[4]}` : ref;
  const size = width || height ? `?w=${width ?? ''}&h=${height ?? ''}&fit=crop&auto=format` : '';
  return `https://cdn.sanity.io/images/${projectId}/${dataset}/${assetPath}${size}`;
}

export function dimensions(image: SanityImage | undefined): {width?: number; height?: number} {
  const meta = image?.asset?.metadata?.dimensions;
  // Sanity image refs encode the intrinsic size: image-<hash>-<w>x<h>-<fmt>.
  const ref = image?.asset?._ref ?? '';
  const match = /^image-[^-]+-(\d+)x(\d+)-/.exec(ref);
  return {
    width: image?.width ?? meta?.width ?? (match ? Number(match[1]) : undefined),
    height: image?.height ?? meta?.height ?? (match ? Number(match[2]) : undefined),
  };
}

export function renderImage(
  image: SanityImage | undefined,
  options: {loading?: 'lazy' | 'eager'; className?: string; alt?: string; width?: number; height?: number} = {},
): string {
  if (!image) return '';
  const size = dimensions(image);
  // Always emit `alt`, even when it is empty: a decorative image needs `alt=""`,
  // and a missing attribute makes screen readers fall back to the file name.
  return `<img${attrs({
    src: imageUrl(image),
    class: options.className,
    loading: options.loading,
    width: options.width ?? size.width,
    height: options.height ?? size.height,
  })} alt="${esc(options.alt ?? image.alt ?? '')}">`;
}

export function renderFigure(
  image: SanityImage | undefined,
  options: {figureClass?: string; loading?: 'lazy' | 'eager'; caption?: string; id?: string} = {},
): string {
  if (!image) return '';
  const caption = options.caption ?? image.caption;
  const body = `${renderImage(image, {loading: options.loading})}${
    caption ? `\n<figcaption>${esc(caption)}</figcaption>` : ''
  }`;
  return `<figure${attrs({id: options.id, class: options.figureClass})}>${body}</figure>`;
}

export type TableInput = {
  ariaLabel: string;
  caption?: string;
  columns?: Array<{key?: string; label: string}>;
  rows: Array<{cells?: string[]}>;
  linkCells?: Array<{row: number; cell: number; label: string; href: string}>;
  className?: string;
  headClassName?: string;
};

/** Content table markup: `.table-scroll > table.data-table` (addendum 2.2). */
export function renderTable(input: TableInput): string {
  const links = new Map((input.linkCells ?? []).map((link) => [`${link.row}:${link.cell}`, link]));
  const head = input.columns?.length
    ? `<thead><tr>${input.columns
        .map((column) => `<th${attrs({class: input.headClassName})}>${esc(column.label)}</th>`)
        .join('')}</tr></thead>`
    : '';
  const body = input.rows
    .map((row, rowIndex) => {
      const cells = (row.cells ?? [])
        .map((cell, cellIndex) => {
          const link = links.get(`${rowIndex}:${cellIndex}`);
          const value = link
            ? `<a href="${esc(link.href)}">${esc(link.label)}</a>`
            : esc(cell);
          return `<td>${value}</td>`;
        })
        .join('');
      return `<tr>${cells}</tr>`;
    })
    .join('');
  return `<div class="table-scroll" role="region" aria-label="${esc(input.ariaLabel)}" tabindex="0"><table class="${cls(
    'data-table',
    input.className,
  )}">${input.caption ? `<caption>${esc(input.caption)}</caption>` : ''}${head}<tbody>${body}</tbody></table></div>`;
}

/* ------------------------------------------------------------------ */
/* Portable text                                                       */
/* ------------------------------------------------------------------ */

function renderSpan(child: Dict, markDefs: Dict[]): string {
  let html = esc(child.text ?? '');
  const marks: string[] = Array.isArray(child.marks) ? child.marks : [];
  for (const mark of marks) {
    if (mark === 'strong') html = `<strong>${html}</strong>`;
    else if (mark === 'em') html = `<em>${html}</em>`;
    else {
      const def = markDefs.find((candidate) => candidate._key === mark);
      if (def?.href) html = `<a${attrs({class: def.class, href: def.href})}>${html}</a>`;
    }
  }
  return html;
}

function renderInline(block: Dict): string {
  const markDefs: Dict[] = Array.isArray(block.markDefs) ? block.markDefs : [];
  return (block.children ?? []).map((child: Dict) => renderSpan(child, markDefs)).join('');
}

export type PortableOptions = {
  /** Render every normal block with this class. */
  paragraphClass?: string;
  /** Map of paragraph index (in the whole body) to class. */
  paragraphClasses?: Record<number, string>;
  /** Render bullet lists with this class. */
  bulletClass?: string;
  /** Skip these block styles. */
  skipStyles?: string[];
};

export type PortableResult = {html: string; blocks: Array<{style?: string; text?: string}>};

/**
 * Minimal PortableText serialiser covering the styles used by the reference
 * snapshot: normal/h2/h3 paragraphs, bullet/number lists, inline links, images
 * and `richTable` content tables.
 */
export function renderPortable(body: Dict[] | undefined, options: PortableOptions = {}): PortableResult {
  const blocks = Array.isArray(body) ? body : [];
  const output: string[] = [];
  const flat: PortableResult['blocks'] = [];
  let paragraphIndex = 0;
  let list: {tag: 'ul' | 'ol'; items: string[]} | null = null;

  const flushList = () => {
    if (!list) return;
    const tag = list.tag;
    output.push(`<${tag}${attrs({class: tag === 'ul' ? options.bulletClass : undefined})}>${list.items.join('')}</${tag}>`);
    list = null;
  };

  for (const block of blocks) {
    if (block._type === 'richTable') {
      flushList();
      output.push(
        renderTable({
          ariaLabel: block.ariaLabel,
          caption: block.caption,
          columns: block.columns,
          rows: block.rows ?? [],
          linkCells: block.linkCells,
        }),
      );
      continue;
    }
    if (block._type === 'image') {
      flushList();
      output.push(renderFigure(block, {loading: 'lazy'}));
      continue;
    }
    if (block._type !== 'block') continue;
    const style = block.style ?? 'normal';
    if (options.skipStyles?.includes(style)) continue;
    if (block.listItem) {
      const tag = block.listItem === 'number' ? 'ol' : 'ul';
      if (!list || list.tag !== tag) {
        flushList();
        list = {tag, items: []} as {tag: 'ul' | 'ol'; items: string[]};
      }
      (list as {tag: 'ul' | 'ol'; items: string[]}).items.push(`<li>${renderInline(block)}</li>`);
      continue;
    }
    flushList();
    flat.push({style, text: block.children?.map((child: Dict) => child.text).join('')});
    const paragraphClass = options.paragraphClasses?.[paragraphIndex];
    paragraphIndex += 1;
    if (style === 'h2') output.push(`<h2>${renderInline(block)}</h2>`);
    else if (style === 'h3') output.push(`<h3>${renderInline(block)}</h3>`);
    else if (style === 'bodyLarge') output.push(`<p class="body-large">${renderInline(block)}</p>`);
    else if (style === 'smallNote') output.push(`<p class="small-note">${renderInline(block)}</p>`);
    else
      output.push(
        `<p${attrs({class: paragraphClass ?? options.paragraphClass})}>${renderInline(block)}</p>`,
      );
  }
  flushList();
  return {html: output.join('\n'), blocks: flat};
}

/** Render a section heading block with an optional action link. */
export function renderSectionHeading(section: Section, action?: string, wrapper = true): string {
  if (!section.heading) return action ?? '';
  const head = `<h2>${esc(section.heading)}</h2>${action ?? ''}`;
  return wrapper ? `<div class="section-heading">${head}</div>` : head;
}
