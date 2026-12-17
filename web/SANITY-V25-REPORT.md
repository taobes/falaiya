# Sanity v2.5 实施与阻塞报告

- 日期：2026-12-17
- 分支：`feat/sanity-renderer-v24`（未合并 `main`，未 push）
- 前置文档：`Sanity-Schema-Spec-Flaia.md`（v2.4，未改动）＋ `SANITY-V25-ADDENDUM.md`
- v2.5 清单绝对路径：`/trae/shared/agv2_b2a6fdefcb6901eb4e439ba523544d685f796fff/sanity-schema/SANITY-V25-ADDENDUM.md`
- v2.5 清单 SHA-256：`754c1e0b3ebe8fc3bc5252876d0ac97973389d46adbc3e9effd608062f95f44f`（208 行）
- 结论：**v2.5 已按批准清单落地并通过校验；但 1:1 DOM/视觉在 v2.5 字段口径下仍无法实现（28/28 页至少各缺一个节点）。按任务第 3/4 条与团队硬规则停止，未写近似 renderer、未生成近似 fixtures。**

---

## 1. 本次已完成

### 1.1 计数冲突的落地结果

| 冲突 | 裁决 | 实现位置 |
| --- | --- | --- |
| 2.5 仍写 T04 4 种 | **T04 = 14 种** | `sanity/schemas/lib/validation.ts` `PRODUCT_CATEGORY_SECTIONS`（10 个 2.11.1 区块 + `productGrid`/`richText`/`faqAccordion`/`ctaBanner`） |
| 3.1 T08 9/11 不一致 | **T08 = 9 种** | `validation.ts` `ALLOWED_SECTIONS.application`：`applicationHero`、`applicationIntroVisual`、`applicationImageSlot`、`applicationPoints`、`applicationSelection`、`briefPanel`、`numberRow`、`productGrid`、`ctaBanner` |
| 3.1 T09 6/7 不一致 | **T09 = 6 种** | `ALLOWED_SECTIONS.blogIndex`：`pageHeader`、`blogLayout`、`blogSidebar`、`blogCategories`、`blogList`、`richText`；`blogFilterList` 保留定义但不进白名单 |
| T11 计数 | **T11 = 6 种** | `ALLOWED_SECTIONS.contact` 保持 6 种 |

### 1.2 v2.5 schema（按 addendum 第 2–9 节）

| addendum | 字段 / 区块 | 实现 |
| --- | --- | --- |
| 2.1 | 所有图片 `caption` | `section-shared.ts` `imageWithAlt()`；`gallery.images[]`；`applicationShowcase.image`；`technicalPanel.images[]`；`product.mediaAlt[].caption`（v2.4 已存在） |
| 2.2 | `richTable` object | 新增 `sanity/schemas/objects/rich-table.ts`，接入 `portableBody` 与 `blogPost.body`；输出固定 `.table-scroll[role=region][aria-label] > table.data-table` |
| 3.1 | `hero.variant/slides[]/controls` | `sections.ts` `hero` |
| 3.2 | `buyerStrip`、`productRangeIndex`、`documentBand`、`technicalPanel`、`applicationShowcase` | 新增 `sanity/schemas/objects/sections-v25.ts` |
| 3.3 | `splitImageText.variant/secondaryImage`；`faqAccordion.variant`；`blogTeaser.variant` | `sections.ts` |
| 4 | `productGrid.variant/directory/filters/resultCountLabel/sidebar` | `sections.ts` |
| 5 | `specGroups.variant`；`applicationTable.intro/links[]`；`documentTable.mode/href/linkLabel`；`ingredientGallery.variant`；`relatedProducts.intro` | `sections-v24.ts` |
| 6 | `applicationHero.breadcrumbItems/introBody`；`applicationPoints.selection`；`applicationSelection.table`；`briefPanel.note/href`；`numberRow.variant/index/title/description` | `sections-v24.ts` |
| 7 | `blogSidebar.blocks += sidebarContact` 与 `sidebarContact`；`blogPost.articleContents/articleSidebar/articleNext`；`blogPost.body` 允许 `richTable` | `sections-v24.ts`、`documents/blog.ts` |
| 8 | `contactGrid.variant/aside/form`；`contactAside.smallNote`；`enquiryForm.fields += request`、`options.{products,requests,applications}` | `sections-v24.ts`、`sections.ts` |

区块总数：v2.3 19 + v2.4 25 + v2.5 5 = **49 个 `pageSection` 变体**，另有 `articleMeta`、`richTable` 两个 object。

### 1.3 文件

- 新增：`sanity/schemas/objects/rich-table.ts`、`sanity/schemas/objects/sections-v25.ts`
- 修改：`sections.ts`、`sections-v24.ts`、`section-shared.ts`、`section-registry.ts`、`lib/validation.ts`、`documents/blog.ts`、`schemas/index.ts`
- 新增（fixture 管线，见 1.5）：`lib/sanity/render/{types,html,index}.ts`、`scripts/fixtures/*`、`scripts/visual/compare-fixtures.mjs`、`tsconfig.fixtures.json`
- **未改动**：v2.4 规格文档、所有 `app/` 页面、`styles/site.css`、`content/pages|home`、`/api/enquiry`

### 1.4 验证

| 检查 | 结果 |
| --- | --- |
| `npx sanity schema validate` | **0 errors / 0 warnings** |
| `npx tsc --noEmit` | 通过 |
| `npm run build` | 通过（SSG 84 页 + Studio + API 路由） |
| `BASE_URL=http://127.0.0.1:3100 npm run test:routes` | 通过：84 content URLs、4 redirects、7 localized 404 |
| `npm run test:visual:inner` | 见第 5 节（420 例） |

### 1.5 Fixture 管线（已就绪，未产出 1:1 数据）

- `scripts/fixtures/index.mjs`：把 28 页快照映射为 `{doc, refs}` bundle（`page`/`productCategory`/`blogPost`），按模板分派提取器。
- `scripts/visual/compare-fixtures.mjs`：编译 `lib/sanity/render/*` 后用与 `compare-inner.mjs` 相同的 DOM 归一化（class 排序、href/action 去 query/hash、src 取 basename、白名单属性）逐页 diff，输出 `tests/visual/fixtures/summary.md`。
- 当前 84 例全部返回 `RendererBlockedError`：**渲染器未写**，因为按第 3 节证据，任何输出都只能是近似结构。管线保留给 v2.6 直接使用。

---

## 2. 1:1 仍被阻塞的证据（按模板）

> 以下均为 `web/content/pages/{en,ru,ar}.json` 与 `web/content/home/*.html` 的真实节点；每条都标注 v2.5 是否已有承载字段。

| 模板 / 页数 | 现有 DOM 节点 | v2.5 状态 |
| --- | --- | --- |
| T01 首页（1） | `.banner-content .actions` 有 **两个** 按钮：`a.button[href=/contact]` + `a.button.secondary[href=/products]` | **缺**：`hero` 只有单个 `cta`，无 `secondaryCta` |
| T01 首页 | `.home-product-section .section-heading > .brand-section-summary > p` 等 4 处右侧说明 | 可承载：`subheading`（渲染约定） |
| T02 关于（1） | `section.pale-section > .content-grid > div > span.scope-note` | **缺**：无 `scopeNote` 字段/区块 |
| T02 关于 | `div.gallery-two` 仅 **2** 张图 | **缺**：`gallery` 校验 `min(3)`，2 图无法成为合法文档 |
| T02 关于 | `p.body-large` | 可承载：`subheading` |
| T03 产品索引（1） | `.catalog-product .product-catalog-attributes` 的 `strong` 标签 “Form” / “Applications”、`.product-catalog-focus` | **缺**：`product`/`productFamily` 无 form/applications/focus **标签文案**（RU/AR 需本地化） |
| T03 产品索引 | `div#empty-results.empty > h2 + p + button` | **缺**：`productGrid.emptyText` 只有文本，无空态结构 |
| T03 产品索引 | `section.inner-banner > div.wrap > h1 + p` | 可承载：`pageHeader`（按 pageType 切换容器，渲染约定） |
| T04 产品分类（11） | `section#overview` 的 `h3 + ul.benefit-list + h3 + p` 与表格混排 | 部分：`richTable` 可承载表格；`ul` 的 `benefit-list` 类无字段（只能全局约定 bullet class） |
| T04 产品分类 | `section#applications` 的 `h3 "Application Evaluation"` | **缺**：`applicationTable` 无 h3 子标题字段（`heading` 渲染为 h2） |
| T04 产品分类 | `section#overview/#applications/#documents` 外层 `.wrap.section.content-grid` | **缺**：`richText`/`applicationTable`/`documentTable` 无 `contentGrid` 变体（仅 `specGroups` 有） |
| T04 产品分类 | `.section-heading > a.text-link "Full product range ›"` | **缺**：`relatedProducts.ctaLabel` 有、`ctaHref` 无 |
| T04 产品分类 | `details.product-family-group > summary > span.product-family-count[aria-label="4 products"]` | 可推导（children 数量） |
| T04 产品分类 | `#specification` 三个表与 `h3/p` 交错 | 可承载：`specGroups.groups[].groupLabel/note` |
| T06 质量（1） | `.document-list > article.document`（2 处共 6 个，含 `span/h3/p/a`） | **缺**：无 `documentList` 区块 |
| T06 质量 | `span.scope-note`、`p.download-note` | **缺**：无字段 |
| T06 质量 | `div.gallery-two`（2 图）、`table.data-table` 在 `.content-grid` 内 | **缺**：同 T02（min 3）、`richText` 无 contentGrid |
| T07 应用索引（1） | `div.application-grid > a.application-card.app-bakery.scene-card > .application-image-slot + .application-card-body` | **缺**：无 applicationGrid/applicationCard 区块；`categoryGrid` 输出类名不同 |
| T08 应用详情（6） | `div.application-hero` 内同时嵌套 `.breadcrumbs` 与 `section.application-intro-visual` | **缺**：`applicationHero` 与 `applicationIntroVisual` 是并列区块，v2.5 只补了 `breadcrumbItems/introBody`，无法形成该嵌套 |
| T08 应用详情 | `.application-image-slot[data-image-slot] > .scene-placeholder`（D08 占位 SVG） | **缺**：`applicationImageSlot.image` 必填，无占位模式 |
| T08 应用详情 | `.application-selection > h3`、`.brief-panel > div > h3` | **缺**：两个区块的 `heading` 都渲染为 h2，当前 DOM 是 h3 |
| T08 应用详情 | `.number-row > span + div > h3 + p` | **缺**：v2.5 规定 `span + h3 + p`，实际多一层 `div` |
| T08 应用详情 | `.product-grid > article.product-card`（`.card-meta` 两个 span、`.image-caption`、`.card-foot`） | **缺**：`productGrid` 无这些子字段/类名映射 |
| T09 博客索引（1） | `.blog-sidebar > h2 "Article Categories"` | **缺**：`blogSidebar` 无 heading 字段 |
| T09 博客索引 | `.catalog-title > h2 + span#blog-count` | **缺**：`blogList` 无列表标题/计数文案字段 |
| T10 博客详情（3） | `.wrap.breadcrumbs` 第三段是分类链接（`/blog` + 分类文本） | **缺**：`blogPost` 无 `breadcrumbItems`（v2.5 只给了 `applicationHero`） |
| T10 博客详情 | `p.article-lead`、`section#section-N` 分段 | 可承载：`excerpt` + `articleContents`（渲染约定） |
| T11 联系（1） | `#enquiry-form` 的 10 个字段 label、3 个 select label、2 个 placeholder、提交按钮 “Prepare my enquiry”、consent 内嵌 `a[href=/privacy]` | **缺**：`enquiryForm` 只有字段枚举与 `consentLabel`，无逐字段 label/placeholder/submitLabel，也无 consent 富文本 |
| T05 产品详情 | 无参考路由、无快照、无 SKU 数据 | 按任务第 4 条：只允许通用模板，**不纳入 28 页验收**，本次未实现 |

> 结论：不是“某几页缺文案”，而是 **class 级 DOM 仍缺容器变体、若干子标题层级、图注/说明段落角色、空态与占位结构、表单标签文案**。继续写 renderer 只能得到近似结构，违反 D10/D17 与任务第 3/4 条。

---

## 3. G7：29 个块级映射（最终选择器 + v2.5 状态）

| # | 区块 | 模板 | 最终选择器 | v2.5 落位 | 1:1 状态 |
| --- | --- | --- | --- | --- | --- |
| 1 | `familyMenu` | T04 | `nav.product-family-menu`（mobile + sidebar 各一份）；`details.product-family-group` / `a.product-family-direct` | `familyMenu` | 可表达（count 由 children 推导） |
| 2 | `rangeSidebar` | T04 | `aside.range-sidebar > h2 + nav.product-family-menu + .sidebar-contact-compact` | `rangeSidebar` + `sidebarContact` | 容器合并需约定 |
| 3 | `sidebarContact` | T04/T03 | `.sidebar-contact`、`.sidebar-contact-compact`、`.sidebar-email` | `sidebarContact` | 可表达 |
| 4 | `productSummaryGrid` | T04 | `.product-detail-main > .product-summary-grid` | `productSummaryGrid` | 可表达（容器由模板决定） |
| 5 | `productSelectionFacts` | T04 | `dl.product-selection-facts > div > dt/dd` | `productSelectionFacts` | 可表达 |
| 6 | `specGroups` | T04 | `#specification .wrap.section.content-grid.product-specification-groups` | `specGroups`（`variant=contentGrid`） | 可表达 |
| 7 | 应用明细表 | T04 | `table.data-table.application-detail-table` | `applicationTable` | **缺 h3 子标题** |
| 8 | 文件表 | T04 | `table.data-table.document-table`（3 列，`Request ›`） | `documentTable`（`mode=link`） | 可表达 |
| 9 | 原料图库 | T04 | `.ingredient-gallery.product-gallery-single > figure#product-image-1` | `ingredientGallery`（`variant=single`） | 可表达（id 由序号生成） |
| 10 | 相关产品 | T04 | `.related-ingredients > article.related-ingredient` | `relatedProducts` | **缺 CTA href** |
| 11 | `applicationHero` | T08 | `div.application-hero`（内嵌 `.breadcrumbs` + `.application-intro-visual`） | `applicationHero` + `applicationIntroVisual` | **嵌套无法表达** |
| 12 | `applicationIntroVisual` | T08 | `section.wrap.application-intro-visual > .application-intro-copy + figure.application-feature-figure` | `applicationIntroVisual` | 可表达（类名由渲染约定） |
| 13 | `applicationImageSlot` | T08/T07 | `.application-image-slot[data-image-slot]` + `.scene-placeholder` | `applicationImageSlot` | **缺占位模式** |
| 14 | `applicationPoints` | T08 | `.application-points > article > h3 + p` | `applicationPoints` | 可表达 |
| 15 | `applicationSelection` | T08 | `.application-selection > h3 + p + .table-scroll` | `applicationSelection`（`table`） | **缺 h3 层级** |
| 16 | `briefPanel` | T08 | `.brief-panel > div > h3 + p` + `a.button` | `briefPanel` | **缺 h3 层级** |
| 17 | `numberRow` | T08 | `.number-row > span + div > h3 + p` | `numberRow`（`variant=process`） | **多一层 div 无法表达** |
| 18 | `blogLayout` | T09 | `section.wrap.section.blog-layout > aside + div` | `blogLayout` | 可表达 |
| 19 | `blogSidebar` | T09 | `aside.blog-sidebar > h2 + .blog-categories + .sidebar-contact` | `blogSidebar`（`sidebarContact`） | **缺侧栏 heading** |
| 20 | `blogCategories` | T09 | `div.blog-categories[role=group] > button > span` | `blogCategories` | 可表达 |
| 21 | `blogList` | T09 | `.catalog-title > h2 + #blog-count`；`.blog-list > article.blog-list-item` | `blogList` | **缺列表标题/计数文案** |
| 22 | `articleMeta` | T10 | `p.article-meta > time` | `blogPost.articleMeta` | 可表达 |
| 23 | 空态 | T09 | `div#blog-empty.empty > h2 + p + button` | `blogList.emptyTitle/emptyBody/emptyCta` | 可表达 |
| 24 | `blogFilterList` | T09 | 无对应 DOM | 不进 T09 白名单 | 不适用 |
| 25 | `contactAside` | T11 | `aside.contact-aside > h2 + a + address + .social-block + .small-note` | `contactAside`（`smallNote`） | 可表达 |
| 26 | `socialBlock` | T11/页脚 | `.social-block[data-social-links]`（D08 空占位） | `socialBlock` + `siteSettings.socialLinks` | 可表达 |
| 27 | `contactGrid` | T11 | `section.wrap.section.contact-grid > aside + div > form#enquiry-form` | `contactGrid`（`variant=contactPage`） | 可表达 |
| 28 | 表单字段 | T11/T08 | `#enquiry-form .form-grid label > span + input/select/textarea` | `enquiryForm.fields[]` + `options` | **缺 label/placeholder/submit 文案** |
| 29 | 备注结构 | T11 | `.form-note`、`.consent`（内嵌 `a[href=/privacy]`）、`#enquiry-status[role=status]` | `formNote/consentLabel/successInline` | **缺 consent 富文本与提交按钮文案** |

17 个待核子元素（`familyMenu__list`、`familyMenu__item`、`familyMenu__sublist`、`rangeSidebar__group`、`rangeSidebar__link`、`rangeSidebar__toggle`、`sidebarContact__avatar`（不存在）、`sidebarContact__role`（不存在）、`sidebarContact__cta`、`productSummaryGrid__card`、`productSummaryGrid__model`、`productSummaryGrid__grade`（不存在）、`productSelectionFacts__label`、`productSelectionFacts__value`、`specGroups__head`、`specGroups__row`、`ingredientGallery__caption`）沿用 v2.4 报告第 5 节结论，v2.5 未改变其选择器。

---

## 4. 决策对照

| 决策 | 本次实现 / 状态 | 验证 |
| --- | --- | --- |
| D05 文案不改写 | 新字段只承载现有快照文案；全部保持 `warning` 级校验；无新增改写要求 | 未改 `content/` 任何文案 |
| D10 1:1 DOM/类名 | **未完成**：第 2 节列出的节点在 v2.5 无字段；未写近似 renderer | fixture 84/84 `RendererBlockedError` |
| D11 文档级 i18n + 事实共享 | 新字段落在 `page`/`productCategory`/`blogPost`；数值仍只在 `productFamily`；无字段级 locale 合并 | schema validate 通过 |
| D17 视觉回归 | 未触碰 `app/` 与 `site.css`；fallback 视觉见第 5 节 | 420 例 0 像素 / 0 DOM |
| D03 无英文回退 | 未新增 `coalesce(..., .en)` | 代码检索无回退 |
| D07 无免责声明 | 新字段不含免责声明语义 | 无新增文案 |
| D13 只做 Presentation + Draft Mode | 未引入行内可视化编辑 | 未改预览逻辑 |
| D18 28 页 × 3 语种 | 路由不变 | `test:routes` 84 通过 |
| D19 品牌 | 未引入参考站品牌图形 | 未改资产 |

---

## 5. 测试结果

| 检查 | 结果 |
| --- | --- |
| `sanity schema validate` | 0 errors / 0 warnings |
| `tsc --noEmit` | 通过 |
| `npm run build` | 通过 |
| `test:routes` | 84 content / 4 redirect / 7 localized 404 通过 |
| `test:visual:inner`（28 页 × 3 语种 × 5 视口 = 420） | 0 像素差 / 0 DOM 差（`tests/visual/inner/summary.md`） |
| `compare-fixtures.mjs`（84 例） | 84 blocked（渲染器未写，见 1.5/第 2 节） |
| 联系页 / `/api/enquiry` | 未改动；路由测试中联系页 200 |

---

## 6. 建议的最小 v2.6 变更（待用户拍板，未实施）

1. `hero.secondaryCta`（`cta`）——首页第二按钮。
2. `gallery` 支持 2 图（`min(2)` 或 `variant=two`）——关于、质量。
3. `scopeNote`（string）或 `contentNote` 区块——关于、质量。
4. `documentList` 区块（`span/h3/p/a` + `note`）——质量 2 处。
5. `richText.variant`（`legal` / `contentGrid`）与段落角色（`bodyLarge`、`smallNote`、`bulletClass`）——关于、隐私、T04。
6. `sectionHeading.description`（支持 `<br>`）——首页、产品索引、应用、质量。
7. 子标题层级：`applicationTable.subheading`、`briefPanel.headingLevel`、`numberRow.itemWrapper`。
8. `productGrid` 卡片标签字段（form/applications/focus）与空态结构；新增 `applicationGrid` 区块（T07）。
9. `blogSidebar.heading`、`blogList.title/countTemplate`、`blogPost.breadcrumbItems`。
10. `enquiryForm.fieldLabels/placeholders/submitLabel`（localized）＋ consent 富文本。
11. `applicationImageSlot.placeholder`（D08 占位模式）。

以上均为“最小字段/变体”，不新增顶层文档类型、不改现有字段语义。批准后再继续 renderer 与 28 页 fixtures（管线已就绪）。

---

## 7. 未完成项

| 项 | 状态 |
| --- | --- |
| 49 区块 renderer | **未实现**（阻塞：第 2 节） |
| 28 页 × 3 语种 fixtures | **未生成 1:1 数据**（管线就绪，84 例 blocked） |
| T05 通用模板 | 未实现；无参考路由/SKU 数据，不纳入 28 页验收 |
| 真实 Sanity 项目 / 内容导入 / Presentation 实测 | 不在本次范围，仍未开始 |
