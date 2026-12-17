import type {RenderBundle, RenderContext} from './types';
import {renderTemplate} from './templates';

export * from './types';
export {esc, attrs, cls, renderTable, renderPortable, renderImage, renderFigure, imageUrl} from './html';

/**
 * Raised when a template renderer cannot express the requested document.
 * Kept for the T05 generic product template, which is out of the 28-page
 * acceptance scope.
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
 */
export function renderDocument(bundle: RenderBundle, context?: Partial<RenderContext>): string {
  const doc = bundle.doc ?? {};
  const ctx: RenderContext = {
    locale: context?.locale ?? (doc.language as RenderContext['locale']) ?? 'en',
    path: context?.path ?? '/',
    refs: bundle.refs ?? {},
    genericProduct: context?.genericProduct,
  };
  return renderTemplate(bundle, ctx);
}
