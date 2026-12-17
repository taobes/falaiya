# Sanity v2.4 实施与阻塞报告

- 日期：2026-12-17
- 分支：`feat/sanity-renderer-v24`（未合并 `main`，未 push）
- 规格：`Sanity-Schema-Spec-Flaia.md`，SHA-256 `ec558db0756eeaef7d3f83154a60e8b2d22491c7dec0a578050f5af6beaf3ca5`（已校验一致）
- 结论：**Schema v2.4 已按 2.11/2.12 落地并通过校验；Renderer 与 28 页 fixtures 的 1:1 无法在 v2.4 字段口径内实现，按任务第 5 条与团队硬规则停止，未写近似结构。**

---

## 1. 本次已完成

### 1.1 Schema v2.4

| 范围 | 实现 |
| --- | --- |
| 2.11.1 产品分类区块 | `familyMenu`、`rangeSidebar`、`sidebarContact`、`productSummaryGrid`、`productSelectionFacts`、`specGroups`、`applicationTable`、`documentTable`、`ingredientGallery`、`relatedProducts` |
| 2.11.2 应用页区块 | `applicationHero`、`applicationIntroVisual`、`applicationImageSlot`、`applicationPoints`、`applicationSelection`、`briefPanel`、`numberRow` |
| 2.11.3 博客区块 | `blogLayout`、`blogSidebar`、`blogCategories`、`blogList`、`blogFilterList`；`articleMeta`（object，挂在 `blogPost`） |
| 2.11.4 联系页区块 | `contactAside`、`socialBlock`、`contactGrid`；`enquiryForm` 扩展 `fields[]`/`requireCompany`/`countrySource`/`consentLabel`/`formNote`/`responsePromise`/`successInline`/`errorMessages` |
| 2.12 文档字段 | `productCategory.familyKeys/gradeOrder`；`productFamily.gradeLabel/specGroups/applicationUses/files/gallery`；`product.specGroupLabels/applicationLabels/fileLabels/galleryCaptions`；`blogPost.articleMeta/listingMeta`；`siteSettings.socialLinks/contactChannels` |
| 白名单 | T04 扩为 2.11.1 的 14 种；T11 扩为 2.11.4 的 6 种；T08/T09 因文档内部计数冲突未改（见第 3 节） |

区块总数：v2.3 的 19 个 + v2.4 的 25 个 = **44 个 `pageSection` 变体**，另有 `articleMeta` object。

### 1.2 文件

- `web/sanity/schemas/objects/section-shared.ts`（新增：通用字段、v2.4 `background`/`spacing`）
- `web/sanity/schemas/objects/sections-v24.ts`（新增：25 个 v2.4 区块 + `articleMeta`）
- `web/sanity/schemas/objects/section-registry.ts`（新增：44 个区块注册表）
- `web/sanity/schemas/objects/sections.ts`（重构复用通用字段；`enquiryForm` 扩展）
- `web/sanity/schemas/objects/pageSection.ts`
- `web/sanity/schemas/documents/{page,productCategory,productFamily,product,blog,siteSettings}.ts`
- `web/sanity/schemas/lib/validation.ts`
- `web/sanity/schemas/index.ts`

### 1.3 验证结果

| 检查 | 结果 |
| --- | --- |
| `npx sanity schema validate` | **0 errors / 0 warnings** |
| `npx tsc --noEmit` | 通过 |
| `npm run build` | 通过（SSG 84 页 + Studio + API 路由） |
| `BASE_URL=http://127.0.0.1:3100 npm run test:routes` | 通过：84 content URLs、4 redirects、7 localized 404 |
| `npm run test:visual:inner` | **通过：420 cases，Pages with pixel diff 0，Pages with DOM diff 0**（2026-12-17T01:24:07Z，`web/tests/visual/inner/summary.md`） |
| `/api/enquiry`、联系页 | 未改动 |

---

## 2. 阻塞项：v2.4 无法表达现有 1:1 DOM

现有 28 页 = `content/pages/{en,ru,ar}.json` 的 27 页 + 首页 `content/home/*`。以下均为 `web/content/pages/en.json` 与 `web/content/home/en.html` 的实际 DOM，不是推测。

| 模板 / 页面 | 现有 DOM 证据 | v2.4 缺口 |
| --- | --- | --- |
| T01 首页（1 页） | 9 个顶层模块：`.home-banner.banner-carousel`（5 个 `.banner-slide` + 前后箭头/圆点/播放/计数）、`.buyer-strip`（4 类买家）、`.home-company`、`.home-product-section`（4 个 `.home-product` + 11 条 `.product-range-index`）、`.home-technical`、`.home-applications`（6 条）、`.home-documents`、`.home-faq-band`（3 条）、`.home-blog-band`（3 条） | `hero` 只有单图，无 `slides[]`/轮播控件；无 buyer strip、range index、documents band、FAQ band 对应区块。19 个旧区块只能近似其中 3–4 个模块 |
| T03 产品索引（1 页） | 1 个 `.filter-bar`（搜索 + 应用筛选 + Reset）、`#result-count`、11 个 `.catalog-product`（每个含 `data-search`/`data-apps`、图片、E 号、Form、Applications、focus、两个 CTA）、11 个 `figcaption`、`.range-links` 目录 | `categoryGrid` 是分类卡片，`productGrid` 只有 `source/products/categoryKey/limit/columns`；没有筛选条、结果计数、catalog 卡片属性、目录侧栏字段 |
| T04 产品分类（11 页） | 每页 10 个顶层区块、**6 个 `.data-table`**、`.anchor-nav`、`.benefit-list`、`.pill-links`、`.related-ingredients`；其中 `#overview` 是 h2 + p + 2 列表格 + h3 + ul + h3 + p；`#specification` 是 3 个表格与 h3/p 交错；`#documents` 是 3 列文本表 + `Request ›` 链接 | `richText` 的 PortableText **禁止表格**（附录 B）；`specGroups` 只有 heading/note/groups/rows，无法承载表格之间的 h3/p/h2 与 bullet list；`documentTable.file` 必填，但参考 DOM 没有 PDF，只有询盘链接；`productSummaryGrid` 规范写成“家族摘要卡”，实际 DOM 是单个产品 hero（图片/标题/短描述/选型 facts） |
| T06 质量（1 页） | 2 个 `.document-list`（共 6 个 `article.document`，含序号/标题/描述/链接）、1 个 `.data-table`、`.section-heading` 右侧说明段落、3 个 `figcaption`、`.download-note` | 无 document-list 区块；`featureGrid` 输出的是优势宫格，不是 `article.document`；`section-heading` 的右侧段落无字段；表格无法进 `richText` |
| T08 应用详情（6 页） | 首块 `div.application-hero` 同时包住 `.breadcrumbs` 与 `.application-intro-visual`；第二块含 `.application-points`、`.application-selection`（表格）、`.brief-panel`；第三块 `.product-grid` 5 张卡；第四块 3 个 `.number-row`，每个是 `span` + `h3` + `p` 的流程步骤 | `applicationHero` 与 `applicationIntroVisual` 是两个顶层区块，无法复现“同一个 `.application-hero` 容器内嵌套”的 DOM；`numberRow` 规定 `value:number` + `label`，实际是 01/02/03 流程步骤（h3+p），语义与标记都不符 |
| T09 博客索引（1 页） | `.blog-layout` > `aside.blog-sidebar`（h2 + `.blog-categories` 5 个按钮 + **`.sidebar-contact`**）+ 列表（`#blog-count`、3 个 `.blog-list-item`、`#blog-empty`） | `blogSidebar.blocks` 枚举只有 `blogCategories/blogFilterList/ctaBanner/newsletter`，**没有 `sidebarContact`**；`blogFilterList` 有筛选/搜索字段，但实际 DOM 没有筛选/搜索，只有分类按钮与结果计数 |
| T10 博客详情（3 页） | `article.article-body` 含 `.article-contents` 目录、4 个 `<section id="section-N">` 包住 h2+p、`.article-next`；`aside.article-sidebar` 含 Related Products / Related Application / More Articles | `blogPost.body` 只有 PortableText，无法生成 `.article-contents`、`section` 包装、`article-next`；`blogPost` 无 `articleSidebar` 字段 |
| T11 联系（1 页） | 单个 `section.contact-grid` 同时包住 `aside.contact-aside` 与 `form#enquiry-form`；aside 含 h2、mailto、2 个 tel、address、`.social-block`、`.small-note`；表单含 10 个 label、3 个 select（product/request/application）、蜜罐 `input[name=website]`、`#enquiry-status` | T11 序列把 `contactAside`/`contactGrid`/`enquiryForm`/`socialBlock` 作为独立顶层区块，无法复现“一个 contact-grid 容器内 aside + form”的 DOM；`contactAside` 无 `small-note` 字段；`enquiryForm.fields[]` 无 `request`（询盘类型）字段 |
| T02 关于（1 页） | `supply-grid` 的 figure/figcaption、`gallery-two` 的 2 个 figcaption、`scope-note` span | `splitImageText.image` 只有 alt，无 figcaption；`gallery.images[]` 只有 alt，无 caption；`scope-note` 无字段 |
| T05 产品详情 | 无参考路由、无快照、无 SKU 数据（`app/[locale]/products/[slug]` 实际渲染 11 个分类页） | 无法做 1:1 对比；`product` 文档也没有可回填的参考内容 |

> 结论：不是“数据不足导致某几页缺文案”，而是 **v2.4 的区块字段无法生成现有 DOM 的容器嵌套、表格/富文本混排、图注、筛选条、轮播、侧栏和文档列表**。继续写 renderer 只能得到近似结构，违反任务第 5 条与 D10/D17。

---

## 3. v2.4 文档内部冲突（需用户拍板）

| # | 位置 | 冲突 |
| --- | --- | --- |
| 1 | 2.5 vs 2.11.1 / 3.1 | 2.5 仍写 `productCategory.sections` 白名单仅 `[richText, productGrid, faqAccordion, ctaBanner]`；2.11.1/3.1 为 14 种。本次按用户指示采用 14 种，2.5 未改 |
| 2 | 3.1 T08 | 写“允许 9 种”，但 2.11.2 实际点名 11 种（7 个新块 + `ctaBanner` + 保留的 `richText`/`splitImageText`/`productGrid`）。无法同时满足 |
| 3 | 3.1 T09 | 写“允许 6 种”，但 2.11.3 的固定序列含 `pageHeader`、`blogLayout`、`blogSidebar`、`blogCategories`、`blogList`、`blogFilterList`，再加可选 `richText` 为 7 种。无法同时满足 |
| 4 | 2.11.4 vs v2.3 | `enquiryForm` 同时出现 `consentLabel`（v2.4）与 `consentText`（v2.3）；本次两者都保留，`consentLabel` 必填 |
| 5 | 2.11.3 | `articleMeta` 被称为区块，但挂在 `blogPost` 上；本次实现为 object，不进入 `sections` |
| 6 | 2.11 | 要求新增区块继承 `background`/`spacing`，但 2.2 的通用字段表没有定义这两个字段及取值；本次按 `default/pale/dark` 与 `compact/normal/spacious` 落地 |
| 7 | 2.11.1 `documentTable` | `file` 必填（PDF ≤10 MB），参考站 DOM 只有 `Request ›` 链接、无文件资产（D08 也未提供） |
| 8 | 2.11.1 `productSummaryGrid` | 规范写“家族摘要卡 / auto 按 categoryKey 查 family”，实际 `.product-summary-grid` 是单产品 hero（图片、标题、E 号、选型 facts、询盘按钮） |
| 9 | 2.11.2 `numberRow` | 规范写 `value:number` 数据行，实际应用页 `.number-row` 是 01/02/03 流程步骤（span + h3 + p） |
| 10 | 2.11.3 `blogSidebar` | `blocks` 枚举无 `sidebarContact`，但实际 `.blog-sidebar` 有 `.sidebar-contact` |
| 11 | 2.11.3 `blogFilterList` | 有 `filters`/`showSearch`/`resultCountTpl`，实际博客页无筛选/搜索，只有 `.blog-categories` 与 `#blog-count` |

---

## 4. G7：29 个块级映射（实际选择器）

| # | 类名 / 区块 | 模板 | 现有 DOM 实际选择器 | schema 落位 |
| --- | --- | --- | --- | --- |
| 1 | `familyMenu` | T04 | `nav.product-family-menu`（在 `.product-directory-mobile` 与 `.range-sidebar` 内各一份） | `familyMenu` |
| 2 | `rangeSidebar` | T04 | `aside.range-sidebar` | `rangeSidebar` |
| 3 | `sidebarContact` | T04/T03 | `.sidebar-contact`、`.sidebar-contact-compact` | `sidebarContact` |
| 4 | `productSummaryGrid` | T04 | `.product-summary-grid` | `productSummaryGrid` |
| 5 | `productSelectionFacts` | T04 | `dl.product-selection-facts` | `productSelectionFacts` |
| 6 | `specGroups` | T04 | `#specification .product-specification-groups` | `specGroups` |
| 7 | 应用明细表 | T04 | `table.application-detail-table` | `applicationTable` |
| 8 | 文件表 | T04 | `table.document-table` | `documentTable` |
| 9 | 原料图库 | T04 | `.ingredient-gallery`、`.product-gallery-single` | `ingredientGallery` |
| 10 | 相关产品 | T04 | `.related-ingredients` > `.related-ingredient` | `relatedProducts` |
| 11 | `applicationHero` | T08 | `div.application-hero` | `applicationHero` |
| 12 | `applicationIntroVisual` | T08 | `.application-intro-visual` | `applicationIntroVisual` |
| 13 | `applicationImageSlot` | T08/T07 | `.application-image-slot[data-image-slot]` | `applicationImageSlot` |
| 14 | `applicationPoints` | T08 | `.application-points` | `applicationPoints` |
| 15 | `applicationSelection` | T08 | `.application-selection` | `applicationSelection` |
| 16 | `briefPanel` | T08 | `.brief-panel` | `briefPanel` |
| 17 | `numberRow` | T08 | `.number-row` | `numberRow` |
| 18 | `blogLayout` | T09 | `section.blog-layout` | `blogLayout` |
| 19 | `blogSidebar` | T09 | `aside.blog-sidebar` | `blogSidebar` |
| 20 | `blogCategories` | T09 | `.blog-categories` | `blogCategories` |
| 21 | `blogList` | T09 | `.blog-list` > `.blog-list-item` | `blogList` |
| 22 | `articleMeta` | T10 | `.article-meta` | `blogPost.articleMeta` |
| 23 | 空态 | T09 | `#blog-empty.empty` | `blogList.emptyTitle/emptyBody/emptyCta` |
| 24 | `blogFilterList` | T09 | 无对应 DOM；仅有 `.catalog-title` + `#blog-count` | `blogFilterList`（无落位） |
| 25 | `contactAside` | T11 | `aside.contact-aside` | `contactAside` |
| 26 | `socialBlock` | T11/页脚 | `.social-block[data-social-links]`（当前空占位，D08） | `socialBlock` + `siteSettings.socialLinks` |
| 27 | `contactGrid` | T11 | `section.contact-grid` | `contactGrid` |
| 28 | 表单字段 | T11/T08 | `#enquiry-form .form-grid label` | `enquiryForm.fields[]` |
| 29 | 备注结构 | T11 | `.form-note`、`.consent`、`#enquiry-status` | `enquiryForm.formNote/responsePromise/consentLabel` |

---

## 5. G7：17 个待核子元素的最终选择器

| # | 待核 BEM 子元素 | 实际选择器 | 结论 |
| --- | --- | --- | --- |
| 1 | `familyMenu__list` | `nav.product-family-menu` | 实际无 `__list` 包装，nav 本身即列表 |
| 2 | `familyMenu__item` | `.product-family-group`、`.product-family-direct` | 两种 item 形态 |
| 3 | `familyMenu__sublist` | `.product-family-links` | 对应 `<div>`，不是 `<ul>` |
| 4 | `rangeSidebar__group` | `.range-sidebar > h2` + `.range-sidebar .product-family-menu` | 无 group 包装 |
| 5 | `rangeSidebar__link` | `.product-family-links a`、`.range-links a` | 已定位 |
| 6 | `rangeSidebar__toggle` | `summary` | 原生 `<details>`，无自定义 toggle |
| 7 | `sidebarContact__avatar` | 不存在 | 现有 DOM 无头像 |
| 8 | `sidebarContact__role` | 不存在 | 现有 DOM 无职位 |
| 9 | `sidebarContact__cta` | `.sidebar-contact a.button`、`.sidebar-contact .sidebar-email` | 已定位 |
| 10 | `productSummaryGrid__card` | `.product-summary-grid` | 单产品 hero，不是卡片网格 |
| 11 | `productSummaryGrid__model` | `.product-full-name`、`.product-identity-tag` | 已定位 |
| 12 | `productSummaryGrid__grade` | 不存在 | 现有 DOM 无 grade 字段 |
| 13 | `productSelectionFacts__label` | `dt` | 已定位 |
| 14 | `productSelectionFacts__value` | `dd`、`dd.product-application-links` | 已定位 |
| 15 | `specGroups__head` | `thead tr th` | 已定位 |
| 16 | `specGroups__row` | `tbody tr` | 已定位 |
| 17 | `ingredientGallery__caption` | `figcaption` | 已定位 |

---

## 6. 决策对照（本次范围）

| 决策 | 本次实现 / 状态 | 验证 |
| --- | --- | --- |
| D05 参考站文案为底稿，不重写 | Schema 保留 `copySource`/`copyParity`/`copyNote`；未改任何页面文案 | 未新增改写 |
| D07 参考站数据视为已核实、无免责声明 | 沿用 `fact.status=verified`；未新增免责声明字段 | schema 中无免责声明 |
| D10 1:1 移植 site.css 与 DOM/类名 | **未完成**：v2.4 无法生成第 2 节所列 DOM；未写近似 renderer | 停止并上报 |
| D11 文档级 i18n + `productFamily` 共享事实 | 2.12 的 `family.*` / `product.*Labels` 按 key join 已建 | `productFamily`/`product` 字段通过 validate |
| D17 视觉回归 | 未改页面渲染代码；fallback 快照不变 | `test:routes` 84 通过；视觉见第 7 节 |
| D03 无英文回退 | 未新增任何 `coalesce(field.en)` | 代码检索无回退 |
| D13 只做 Presentation + Draft Mode | 未引入行内可视化编辑 | 未改预览逻辑 |
| D18 28 页 × 3 语种 | 路由仍为 84 页 | `test:routes` 通过 |

---

## 7. 未完成项与测试状态

| 项 | 状态 |
| --- | --- |
| Renderer（19 + 25 区块） | **未实现**（阻塞：第 2、3 节） |
| 11 个 `productCategory` 详情数据 | **未生成**（阻塞：6 张表/页无字段落位；`documentTable.file` 无资产） |
| 28 页 Sanity-shaped fixtures + DOM/视觉对比 | **未生成**（阻塞：同上） |
| T05 `product` 详情 | **无法 1:1 验证**（无参考路由/快照/SKU 数据） |
| 联系页 / `/api/enquiry` | 未改动；`test:routes` 中联系页 200 |
| `npm run test:visual:inner` | **通过：420 cases，0 像素 / 0 DOM**（见 `web/tests/visual/inner/summary.md`） |

---

## 8. 建议的最小 v2.5 变更（待用户拍板）

1. 增加通用 `contentTable` 区块（`caption`、`columns[]`、`rows[{cells[], links[]}]`），或允许 PortableText 内嵌 `table` object；用于 T04 `#overview`/`#specification`、T06 包装表。
2. `splitImageText.image`、`gallery.images[]`、`hero.image` 增加 `caption`（图注）字段。
3. `hero` 增加 `slides[]`（image/alt/ariaLabel）与轮播控制字段；新增 `buyerStrip`/`rangeIndex`/`documentBand`/`faqBand` 或允许首页使用 `homeSections` 专用区块。
4. `productGrid` 增加 `variant: catalog|cards|featured`、`filters[]`、`resultCountLabel`、`directory` 字段；用于 T03。
5. `documentTable` 增加 `linkOnly` 模式（无 `file` 时渲染 `Request ›` 链接）。
6. `blogSidebar.blocks` 增加 `sidebarContact`；`blogPost` 增加 `articleSidebar` 与 `articleContents`（或允许 `blogPost.body` 生成 section 包装）。
7. `contact` 模板改为一个 `contactGrid` 容器内嵌 `contactAside` + `enquiryForm`；`contactAside` 增加 `smallNote`；`enquiryForm.fields[]` 增加 `request`。
8. `numberRow` 增加 `variant: stats|process`，或改用 `processSteps` 渲染应用页流程。
9. 明确 T08/T09 白名单的最终计数（3.1 的 9/6 与 2.11 的 11/7 二选一）。
10. 提供 `productFamily.files` 的真实 PDF 或明确允许 `documentTable.linkOnly`；提供 T05 的 SKU 清单与参考页。

在 v2.5 确认前，不写 renderer、不生成 fixtures、不用近似 DOM 替代。
