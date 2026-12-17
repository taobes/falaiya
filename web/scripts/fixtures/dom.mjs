/** DOM helpers for turning the checked-in snapshots into Sanity fixtures. */
import {parse} from 'node-html-parser';

export function root(html) {
  return parse(html ?? '', {comment: false});
}

export function elements(parent) {
  return parent.childNodes.filter((node) => node.nodeType === 1);
}

export function text(el) {
  return (el?.text ?? '').replace(/\s+/g, ' ').trim();
}

export function attr(el, name) {
  return el?.getAttribute?.(name) ?? undefined;
}

export function cls(el) {
  return (attr(el, 'class') ?? '').split(/\s+/).filter(Boolean);
}

export function hasClass(el, name) {
  return cls(el).includes(name);
}

export function lines(el) {
  if (!el) return [];
  const html = el.innerHTML ?? '';
  const parts = html.split(/<br\s*\/?>/i);
  return parts.map((part) => text(parse(part))).filter(Boolean);
}

/** Preserve empty lines between consecutive <br> elements (addresses). */
export function linesRaw(el) {
  if (!el) return [];
  const html = el.innerHTML ?? '';
  return html.split(/<br\s*\/?>/i).map((part) => text(parse(part)));
}

export function image(el, extra = {}) {
  if (!el) return undefined;
  const src = attr(el, 'src');
  if (!src) return undefined;
  const width = attr(el, 'width');
  const height = attr(el, 'height');
  return {
    _type: 'image',
    asset: {_ref: `local:${src}`},
    alt: attr(el, 'alt') ?? '',
    ...(width ? {width: Number(width)} : {}),
    ...(height ? {height: Number(height)} : {}),
    ...extra,
  };
}

export function figureImage(figureEl) {
  if (!figureEl) return undefined;
  const img = figureEl.querySelector('img');
  const caption = text(figureEl.querySelector('figcaption'));
  return image(img, caption ? {caption} : {});
}

export function slugOf(href = '') {
  return href.split('?')[0].split('#')[0].split('/').filter(Boolean).pop() ?? '';
}

export function portableFrom(container) {
  const blocks = [];
  const markDefs = [];
  let key = 0;
  const inline = (el) => {
    const children = [];
    const walk = (node, marks = []) => {
      if (node.nodeType === 3) {
        const value = node.text.replace(/\s+/g, ' ');
        if (value.trim()) children.push({_type: 'span', _key: `s${key++}`, text: value, marks: [...marks]});
        return;
      }
      if (node.nodeType !== 1) return;
      const tag = node.tagName?.toLowerCase();
      if (tag === 'br') {
        children.push({_type: 'span', _key: `s${key++}`, text: '\n', marks: [...marks]});
        return;
      }
      if (tag === 'a') {
        const mark = `l${key++}`;
        markDefs.push({
          _key: mark,
          _type: 'link',
          href: attr(node, 'href') ?? '',
          ...(hasClass(node, 'text-link') ? {class: 'text-link'} : {}),
        });
        node.childNodes.forEach((child) => walk(child, [...marks, mark]));
        return;
      }
      const next = tag === 'strong' || tag === 'b' ? [...marks, 'strong'] : tag === 'em' || tag === 'i' ? [...marks, 'em'] : marks;
      node.childNodes.forEach((child) => walk(child, next));
    };
    el.childNodes.forEach((node) => walk(node));
    return children;
  };
  const pushBlock = (style, el, listItem) => {
    const children = inline(el);
    blocks.push({
      _type: 'block',
      _key: `b${key++}`,
      style,
      ...(listItem ? {listItem} : {}),
      markDefs: markDefs.splice(0),
      children,
    });
  };
  const walkNode = (el) => {
    const tag = el.tagName?.toLowerCase();
    if (tag === 'h2') pushBlock('h2', el);
    else if (tag === 'h3') pushBlock('h3', el);
    else if (tag === 'p') pushBlock(hasClass(el, 'small-note') ? 'smallNote' : hasClass(el, 'body-large') ? 'bodyLarge' : 'normal', el);
    else if (tag === 'ul' || tag === 'ol') {
      elements(el).forEach((li) => pushBlock('normal', li, tag === 'ol' ? 'number' : 'bullet'));
    } else if (tag === 'div' && hasClass(el, 'table-scroll')) {
      const table = el.querySelector('table');
      if (table) blocks.push(tableBlock(table, attr(el, 'aria-label')));
    } else if (tag === 'table') {
      blocks.push(tableBlock(el, ''));
    }
  };
  elements(container).forEach(walkNode);
  return blocks;
}

export function tableBlock(table, ariaLabel = '') {
  const head = table.querySelector('thead');
  const body = table.querySelector('tbody') ?? table;
  const columns = head
    ? elements(head.querySelector('tr')).map((th) => ({label: text(th)}))
    : undefined;
  const rows = elements(body)
    .filter((tr) => tr.tagName?.toLowerCase() === 'tr')
    .map((tr) => ({cells: elements(tr).map((td) => text(td))}));
  return {
    _type: 'richTable',
    _key: `t${Math.random().toString(36).slice(2, 8)}`,
    ariaLabel,
    ...(columns ? {columns} : {}),
    rows,
  };
}

export function tableInput(scope) {
  const scroll = scope.querySelector('.table-scroll');
  const table = scope.querySelector('table');
  const head = table?.querySelector('thead');
  const columns = head ? elements(head.querySelector('tr')).map((th) => ({label: text(th)})) : undefined;
  const rows = elements(table?.querySelector('tbody') ?? table)
    .filter((tr) => tr.tagName?.toLowerCase() === 'tr')
    .map((tr) => ({cells: elements(tr).map((td) => text(td))}));
  return {ariaLabel: attr(scroll, 'aria-label') ?? '', columns, rows};
}
