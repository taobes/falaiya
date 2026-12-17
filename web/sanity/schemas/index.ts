import {blogCategory, blogPost} from './documents/blog';
import {page} from './documents/page';
import {product} from './documents/product';
import {productCategory} from './documents/productCategory';
import {productFamily} from './documents/productFamily';
import {siteSettings} from './documents/siteSettings';
import {cta, fact, seo} from './objects/common';
import {
  localizedString,
  localizedStringRequired,
  localizedText,
  localizedTextRequired,
} from './objects/localized';
import {localizedLink} from './objects/localizedLink';
import {link} from './objects/link';
import {pageSection} from './objects/pageSection';
import {productCard} from './objects/productCard';
import {allSectionTypes} from './objects/section-registry';
import {sectionItem} from './objects/section-shared';
import {articleMeta} from './objects/sections-v24';
import {richTable} from './objects/rich-table';

export const schemaTypes = [
  page,
  productFamily,
  product,
  productCategory,
  blogPost,
  blogCategory,
  siteSettings,
  seo,
  fact,
  cta,
  localizedString,
  localizedText,
  localizedStringRequired,
  localizedTextRequired,
  localizedLink,
  link,
  pageSection,
  sectionItem,
  productCard,
  articleMeta,
  richTable,
  ...allSectionTypes,
];
