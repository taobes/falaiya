# Sanity renderer v2.6 report (28-page audit)

Branch: `feat/sanity-renderer-v24` — not merged, not pushed.
Scope: full 28-page DOM audit, v2.6 schema fields, renderer, 28-page fixtures.
T05 `product` detail remains a generic template and is outside the 28-page set.

## 1. Audit

- Inventory script: `web/tests/audit/dom-inventory.mjs`.
- Output: `web/tests/audit/dom-inventory.md` and `.json`.
- 28 page keys × 3 locales = 84 reference pages; 5,508 recorded elements.
- en/ru/ar trees are identical per page key; only text/ARIA labels differ.
- Every audited element is expressible with typed fields. No generic raw-HTML
  field was added and no reference node was approximated.
- Full gap list (66 audited gap items across 12 templates) and field list:
  `/trae/shared/agv2_b2a6fdefcb6901eb4e439ba523544d685f796fff/sanity-schema/SANITY-V26-ADDENDUM.md`
  SHA-256 `7707a00b02fbb2eeeeec0ace1c1833bf5eac5e2d0c89e08345995e2b218d7ae9`.

## 2. v2.6 scope delivered

- 3 new pageSection types: `documentList`, `applicationGrid`, `anchorNav`.
- 52 section types total: v2.3 19 + v2.4 25 + v2.5 5 + v2.6 3.
- Existing sections extended with only 1:1 fields (line arrays, variants, ARIA
  labels, caption/width/height, facts, field definitions, empty states).
- Document fields: `productCategory.breadcrumbs`, `blogPost.breadcrumbs`,
  `blogPost.articleContents.ariaLabel`, `blogPost.articleSidebar.relatedApplicationHref`,
  `product.catalog`, `productFamily.identityTag`.
- No new top-level document type, no design change, no `content/`, `app/`,
  `styles/site.css` or `/api/enquiry` change.

## 3. G7 selector mapping

Reference block-level selectors used by the renderer. Class order is
normalised, so the sorted class list is the contract.

| Section type | Reference selector |
| --- | --- |
| hero | `section.home-banner.banner-carousel` |
| buyerStrip | `div.buyer-strip > div.wrap` |
| splitImageText | `section.section.wrap.home-company`, `section.wrap.section.supply-grid.wide-rule`, `section.wrap.section.quality-support-visual.wide-rule` |
| productGrid | `section.home-product-section.section`, `.product-grid`, `section.section.wrap.catalog-layout` |
| productRangeIndex | `.product-range-index` |
| technicalPanel | `section.home-technical` |
| applicationShowcase | `section.section.wrap.home-applications` |
| documentBand | `section.section.home-documents` |
| faqAccordion | `section.home-faq-band`, `#product-faq.pale-section` |
| blogTeaser | `section.home-blog-band` |
| pageHeader | `div.wrap.breadcrumbs` + `section.page-intro.wrap` or `section.inner-banner > div.wrap` |
| gallery | `section.section.wrap` + `.gallery-two` |
| richText | `article.wrap.section.editorial`, `section.wrap.section.content-grid`, `section.pale-section > .wrap.section` |
| documentList | `section.wrap.section` or `section.pale-section > .wrap.section` + `.document-list` |
| applicationGrid | `section.section.wrap > .application-grid` |
| applicationPoints | `.section-heading` + `.application-points` |
| applicationHero | `div.application-hero` + `section.wrap.application-intro-visual` |
| applicationSelection | `.application-selection` |
| briefPanel | `.brief-panel` |
| numberRow | `section.wrap.section.content-grid` + `.number-row` |
| familyMenu | `details.product-directory-mobile`, `aside.range-sidebar > nav.product-family-menu` |
| sidebarContact | `.sidebar-contact`, `.sidebar-contact.sidebar-contact-compact` |
| productSummaryGrid | `.product-summary-grid` |
| specGroups | `section#specification.pale-section` + `.product-specification-groups` |
| applicationTable | `section#applications.wrap.section.content-grid` |
| documentTable | `section#documents.pale-section` |
| ingredientGallery | `section#product-gallery.wrap.section` + `.ingredient-gallery` |
| relatedProducts | `section.wrap.section` + `.related-ingredients` |
| anchorNav | `div.wrap.anchor-nav` |
| blogLayout | `section.wrap.section.blog-layout` |
| blogSidebar | `aside.blog-sidebar` |
| blogCategories | `.blog-categories[role=group]` |
| blogList | `.catalog-title` + `.blog-list` + `#blog-empty.empty[hidden]` |
| contactGrid | `section.wrap.section.contact-grid` |
| contactAside | `aside.contact-aside` |
| socialBlock | `.social-block[data-social-links]` |
| blogPost template | `section.wrap.section.article-layout` |

Key sub-elements verified in the same comparison:

- hero: `.banner-slide`, `.banner-dot`, `.banner-ui[hidden]`, `.banner-status`
- product cards: `.catalog-product`, `.product-card`, `.home-product`
- family menu: `.product-family-group[open]`, `.product-family-direct[aria-current]`
- product summary: `.product-main-image`, `.product-gallery-shortcuts`, `.product-selection-facts`
- tables: `.table-scroll[role=region]` + `table.data-table`
- application cards: `.application-image-slot` + `.scene-placeholder` (D08)
- form: `#enquiry-form`, `.form-grid`, `label.consent`, honeypot `[aria-hidden]`,
  `#enquiry-status[hidden]`

## 4. Tests

All commands run from `web/`.

| Check | Command | Result |
| --- | --- | --- |
| Schema | `npx sanity schema validate` | 0 errors, 0 warnings |
| Types | `npx tsc --noEmit` | pass |
| Fixture DOM | `node scripts/visual/compare-fixtures.mjs` | 84/84 cases, 0 DOM diffs |
| Fixture pixel | `node scripts/visual/compare-fixtures-pixel.mjs` | 252/252 cases (28×3×3), 0 pixel diffs |
| Build | `npm run build` | PASS |
| Routes | `BASE_URL=http://127.0.0.1:3100 npm run test:routes` | 84 content URLs, 4 redirects, 7 localized 404 cases |
| Fallback visual | `CHROME_PATH=/opt/google/chrome/chrome npm run test:visual:inner` | 420 cases, 0 pixel / 0 DOM |
| Contact + API | diff scope check | no change to `app/`, `components/`, `content/`, `styles/site.css`, `/api/enquiry` |

Fixture outputs:

- `web/tests/visual/fixtures/summary.md`
- `web/tests/visual/fixtures-pixel/summary.md`

## 5. Decision compliance

| Decision | Implementation | Verification |
| --- | --- | --- |
| D05 | Copy comes from the checked-in reference snapshots; brand/fact corrections already in `content/` are preserved. No rewrite. | Fixture DOM text diff 0 on 84 cases. |
| D10 | Renderers emit the reference DOM/classes; `styles/site.css` is untouched; preflight not introduced. | Pixel diff 0 on 252 cases; no CSS diff. |
| D11 | Product facts stay on `productFamily` (`identityTag`, specs); localized card labels are on `product.catalog`; page content is one document per language. | Schema validate; fixture bundles use `doc.language` + `refs`. |
| D17 | Machine checks: 84 fixture DOM cases + 252 fixture pixel cases + existing 420 fallback visuals. Human sign-off of the 12 key pages remains a release gate and is not claimed here. | Summary files above. |
| D01/D02 | No route change; renderer is not routed yet. `/en` redirect untouched. | Route suite. |
| D04 | Brand strings come from `content/` (`Flaia`, `sales@flaiafood.com`). | Fixture text diff 0. |
| D08 | Application scenes use the existing `scene-placeholder`; social slots stay empty. | Pixel parity with social enhancement disabled; fallback suite covers the enhanced state. |
| D19 | No reference FALAIYA logo is emitted by the renderer. | DOM inventory shows header/footer outside `<main>`. |

## 6. Remaining gaps / notes

1. T05 `product` detail is a generic template only; it has no reference route or
   SKU data and is not part of the 28-page acceptance set.
2. The renderer is not wired into `app/[locale]` yet; the fallback path is
   unchanged and remains the production path. Wiring requires the Sanity
   project/client configuration (D11/D12) and is outside this task.
3. Fixture pixel comparison runs with scripting disabled so it compares the
   server-rendered fallback with fixture markup; client enhancements (menu,
   carousel, filters, social placeholders) are covered by the 420-case fallback
   visual suite.
4. Human visual sign-off (D17) still needs the 12 key pages; no manual sign-off
   is claimed in this report.
