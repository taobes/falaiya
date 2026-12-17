/** Shared types for the Sanity section renderer and its fixture bundles. */

export type Locale = 'en' | 'ru' | 'ar';

export type Dict = Record<string, any>;

export type Section = Dict & {_type: string; _key?: string};

export type SanityImage = Dict & {
  _type?: 'image';
  asset?: {_ref?: string; metadata?: {dimensions?: {width?: number; height?: number}}};
  alt?: string;
  caption?: string;
  width?: number;
  height?: number;
};

export type RenderBundle = {
  /** The document being rendered (page / productCategory / blogPost / product). */
  doc: Dict;
  /** Resolved references: what a GROQ projection would return alongside the document. */
  refs?: {
    site?: Dict;
    families?: Dict[];
    products?: Dict[];
    posts?: Dict[];
    categories?: Dict[];
    [key: string]: any;
  };
};

export type RenderContext = {
  locale: Locale;
  path: string;
  refs: NonNullable<RenderBundle['refs']>;
  /** Feature flag used by the T05 generic template. */
  genericProduct?: boolean;
};

export type TemplateRenderer = (bundle: RenderBundle, ctx: RenderContext) => string;
