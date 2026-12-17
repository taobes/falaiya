import type {RenderBundle, RenderContext} from './types';

export * from './types';
export {esc, attrs, cls, renderTable, renderPortable, renderImage, renderFigure, imageUrl} from './html';

/**
 * Raised when a template renderer is requested before the schema can express
 * the reference DOM. See SANITY-V25-REPORT.md for the blocking fields.
 */
export class RendererBlockedError extends Error {
  constructor(template: string, reason: string) {
    super(`Renderer blocked (${template}): ${reason}`);
    this.name = 'RendererBlockedError';
  }
}

/**
 * Entry point shared by the Sanity-backed loader and the fixture comparison.
 * Returns the inner HTML of `<main id="main">`.
 *
 * v2.5 note: no template renderer is registered. Each template still needs at
 * least one field that the approved v2.5 addendum does not define, so emitting
 * HTML here would be an approximation rather than the 1:1 port required by
 * D10/D17. The dispatch table below is ready for the v2.6 field set.
 */
export function renderDocument(bundle: RenderBundle, context?: Partial<RenderContext>): string {
  const doc = bundle.doc ?? {};
  const template = String(doc._type ?? 'unknown');
  const pageType = String(doc.pageType ?? '');
  throw new RendererBlockedError(
    pageType ? `${template}:${pageType}` : template,
    (context as RenderContext | undefined)?.path
      ? `no v2.5 field set can reproduce ${String((context as RenderContext).path)}`
      : 'template fields are incomplete for 1:1 DOM',
  );
}
