# SEO 基线 02：Metadata、Sitemap、Robots 规范

| 项目 | 内容 |
| --- | --- |
| 版本 | v1.1 |
| 日期 | 2026-12-16 |
| 依据 | 决策基线 v2（D01/D02/D05/D07/D09/D11/D15/D18/D19）+ 2026-12-16 SEO 决策 |
| 站点 | `https://www.flaiafood.com`（单域：`/`、`/ru/`、`/ar/`） |
| 适用 | Next.js App Router（D09），CMS 为 Sanity（D11） |
| 配套 | `01-page-metadata-inventory.md` 提供 84 页逐页取值 |

---

## 1. Metadata 规范

### 1.1 单一来源与生成方式

- 每个可路由文档在 Sanity 中带一个 `seo` 对象：`seo.title`、`seo.description`、`seo.ogImage`（可选）、`seo.noindex`（布尔，默认 false）。
- 页面通过 `generateMetadata()` 读取 `seo`；缺字段时按 §1.2 / §1.4 的模板回退生成，**禁止在组件里硬编码文案**。
- 语言中立事实（牌号、E 号、化学名）取自 `productFamily`，不随语种重复维护（D11）。
- 任何页面不得出现两个 `<title>` 或重复 `description`；构建期加断言（见 §5）。

### 1.2 Title 规则

| 页面类型 | 模板 | 示例 |
| --- | --- | --- |
| 首页 | `{核心词}, {价值主张} \| Flaia Food Ingredients` | Food emulsifiers, thoughtfully supplied \| Flaia Food Ingredients |
| 产品列表 | `Product directory \| Flaia Food Ingredients` | 同左 |
| 产品详情 | `{牌号} — {化学名} \| Flaia Food Ingredients` | DATEM — Diacetyl Tartaric Acid Esters of Mono- and Diglycerides \| Flaia Food Ingredients |
| 应用列表 | `Applications \| Flaia Food Ingredients` | 同左 |
| 应用详情 | `{应用} emulsifier applications \| Flaia Food Ingredients` | Bakery emulsifier applications \| Flaia Food Ingredients |
| 博客列表 | `Blog \| Flaia Food Ingredients` | 同左 |
| 博客文章 | `{文章标题} \| Flaia Food Ingredients` | Choosing a food emulsifier: start with the application \| Flaia Food Ingredients |
| 关于 / 质量 / 联系 / 隐私 | `{页面名} \| Flaia Food Ingredients` | About Flaia \| Flaia Food Ingredients |
| 404 | `{本地化 404 标题} \| Flaia Food Ingredients` | Page not found \| Flaia Food Ingredients |

硬规则：

1. 品牌后缀只出现一次，统一为 `| Flaia Food Ingredients`。
2. **分隔符统一为 `|`**：参考站的 `—`（RU/AR 首页、联系、质量、隐私）在实现时仅替换分隔符，**不动文字**；仍以 `01` 清单的字符串为准，仅分隔符差异。
3. 不出现 `FALAIYA`、不出现 `.html`、不堆砌关键词（同一词不重复超过 1 次）。
4. 目标 ≤ 60 字符；本期按 D05/D06 **照发**参考站原文，超长项见 §1.3，不得擅自压缩。

### 1.3 超长 Title 压缩规则（需确认后执行）

触发条件：字符数 > 60（英文按字符计）。压缩顺序，逐级执行：

1. 后缀 `| Flaia Food Ingredients` → `| Flaia`（仅产品/应用/博客页）。
2. 化学名保留首个核心词，去掉 `of Mono- and Diglycerides` 之外的重复修饰（如 `Citric Acid Esters of Mono- and Diglycerides` → `Citric Acid Esters`）。
3. 仍超长则删价值短语，保留「牌号 + E 号 + 品类」。

禁止：删除牌号、删除 E 号、把两个关键词硬拼。

当前超限页数（品牌替换后）：EN 14 / RU 16 / AR 13（>60）；EN 6 / RU 10 / AR 4（>70）。

### 1.4 Description 规则

- 长度 70–160 字符，单段、两句话结构：**能做什么** + **下一步**（如 "Share your process before selecting a grade."）。
- 不使用「click here」「learn more」开头，不写感叹号；只写参考站已出现的承诺（认证、产能、交期），参考站没有的不新增（D05）。
- 产品页描述可沿用参考站已发布的规格、MOQ、包装、储存等商务信息（D07 v2），不新增参考站没有的数字。
- **不写免责声明**：「仅供参考」「以报价为准」「subject to confirmation」「indicative」「ориентировочный」「استرشادي」等一律不进入 title / description / H1（D07 v2）。
- 每页唯一；不得跨语种复制英文原文（RU/AR 用各自译稿）。
- 404 与隐私页描述按 `01` §5 / §7 处理，隐私页须在 D14 改写后重写。

### 1.5 H1 规则

- 每页有且仅有 1 个 `<h1>`。
- H1 与 title 不完全相同（参考站现状即如此，保留）。
- 产品页 H1 为两段：`{牌号}` + `{化学名}`，DOM 中**必须有空白或换行**（修复参考站 `CITREMCitric…` 粘连，见 `01` §7）。
- 应用页 H1 为应用名（如 `Bakery`）；列表页 H1 为品类名（如 `Food Applications`）。
- 标题层级从 H1 起连续，不跳级；正文 H2/H3 由模板与 CMS 富文本共同保证。

### 1.6 Canonical 规则

- 每页输出**自引用**绝对地址，协议 `https`、主机 `www.flaiafood.com`、无 query、无片段。
- 语种根带尾斜杠：`/`、`/ru/`、`/ar/`；其余路径不带尾斜杠：`/products/datem`。
- 不跨语种 canonical；不做「多页指向一页」的聚合（本期无重复内容页）。
- 404、预览、草稿不输出 canonical。
- `/en`、`/en/*` 永不作 canonical，只做 301（见 `04` §2）。

### 1.7 robots meta 规则

| 场景 | 取值 |
| --- | --- |
| 正常内容页 | `index,follow`（默认，可省略但建议显式输出） |
| 404（三套本地化） | `noindex,follow` |
| 草稿预览（Draft Mode） | `noindex,nofollow` + `X-Robots-Tag: noindex` |
| `/studio`（Sanity Studio） | `noindex,nofollow` |
| 缺失译文 | 不出页面，返回 404（见 `04` §3） |

禁止对正常页面输出 `noindex`；禁止用 `robots.txt` 代替 `noindex` 处理单页。

### 1.8 Open Graph / Twitter 字段

| 字段 | 取值 |
| --- | --- |
| `og:type` | 内容页 `website`；博客文章 `article` |
| `og:site_name` | `Flaia Food Ingredients` |
| `og:title` / `og:description` | 与 title / description 同值 |
| `og:url` | 与 canonical 同值 |
| `og:locale` | `en_US` / `ru_RU` / `ar_AR` |
| `og:locale:alternate` | 其余两个语种各一条（参考站缺失，本期补） |
| `og:image` | 绝对地址，1200×630，< 300 KB；产品/应用页可用专属图，缺省用中性占位图 |
| `og:image:width` / `height` | `1200` / `630` |
| `twitter:card` | `summary_large_image` |
| `twitter:title` / `description` / `image` | 与 OG 同值 |

说明：参考站 `og-banner.jpg` 为 1200×406，比例不符，须重出 1200×630 占位图；**交付前不得使用 FALAIYA 图形**（D19），客户提供前用中性图并在交付说明标注（D08）。

---

## 2. Sitemap 规范

### 2.1 形式

- 单一文件：`https://www.flaiafood.com/sitemap.xml`，由 `app/sitemap.ts` 生成（D09），不手工维护静态 XML。
- 当前 84 条 URL，远低于单文件 50,000 条 / 50 MB 上限，**本期不用 sitemap index**。后续内容超过 1,000 条再拆分为 index + 分语种子 sitemap。

### 2.2 收录范围

| 纳入 | 排除 |
| --- | --- |
| 28 个内容页 × 3 语种 = 84 条（含 `/`、`/ru/`、`/ar/`） | 404（3 套） |
|  | `/api/*`、`/studio` |
|  | 草稿、未发布、预览 URL |
|  | 缺失译文（不生成页面，也不入 sitemap） |
|  | 带 query 的 URL、`/en/*` |

### 2.3 每条 URL 的字段

- `<loc>`：绝对地址，与 canonical 完全一致。
- `<lastmod>`：ISO 8601，取 Sanity 文档 `_updatedAt`；不得早于实际内容变更。
- `<xhtml:link rel="alternate" hreflang="…">`：每条约 4 个（en / ru / ar / x-default），**参考站 sitemap 缺此项，本期必须补**。
- 不输出 `<changefreq>`、`<priority>`（Google 已忽略，且易失真）。

示例（产品详情，英文条目）：

```xml
<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
  <url>
    <loc>https://www.flaiafood.com/products/datem</loc>
    <lastmod>2026-12-16T00:00:00+00:00</lastmod>
    <xhtml:link rel="alternate" hreflang="en" href="https://www.flaiafood.com/products/datem"/>
    <xhtml:link rel="alternate" hreflang="ru" href="https://www.flaiafood.com/ru/products/datem"/>
    <xhtml:link rel="alternate" hreflang="ar" href="https://www.flaiafood.com/ar/products/datem"/>
    <xhtml:link rel="alternate" hreflang="x-default" href="https://www.flaiafood.com/products/datem"/>
  </url>
  <!-- 其余 83 条同构 -->
</urlset>
```

### 2.4 生成与校验

- 生成时按「语种文档是否存在」决定 hreflang 条目，缺译语种不输出（与 `04` §3 一致）。
- 校验：条数 = 84；`loc` 无 `.html`、无重复、无尾斜杠（语种根除外）；每条 hreflang 均为 4 条且互相回链。
- 提交：上线后于 GSC 提交 `sitemap.xml`，并用「网址检查」抽验 3 个语种各 1 页。

---

## 3. robots.txt 规范

### 3.1 内容（生产环境）

```text
User-agent: *
Allow: /

Disallow: /api/
Disallow: /studio

Sitemap: https://www.flaiafood.com/sitemap.xml
```

### 3.2 规则

1. **不要** `Disallow: /_next/`、`/assets/`：搜索引擎需要抓取 CSS/JS/图片才能正确渲染与评估。
2. `Disallow: /api/` 防止询盘接口被爬；`/studio` 防 CMS 后台被索引（D11）。
3. 不设 `Crawl-delay`（Google 不支持，Bing 会误解）。
4. `Sitemap` 用绝对地址，且与实际文件一致；`robots.txt` 本身不缓存过期内容。
5. 预览环境（Vercel Preview / 分支域名）单独返回 `User-agent: *` + `Disallow: /`，并加响应头 `X-Robots-Tag: noindex`，避免预览页被收录。
6. 不对 AI 爬虫做额外放行/封禁（本期无相关决策）；如后续需要，单独走决策。

### 3.3 与 404 的分工

`robots.txt` 只做目录级屏蔽；页面级「不索引」一律用 `noindex`（§1.7）。**不要**用 `Disallow` 屏蔽需要传递权重的页面。

---

## 4. 结构化数据规范

### 4.1 现状与目标

参考站已有：`Organization`、`WebSite`（首页）、`BreadcrumbList`（内页）、`BlogPosting`（3 篇 × 3 语种）。
缺失：`Product`（11 个产品页）、`FAQPage`（首页与 11 个产品页有可见 FAQ 区块）。

### 4.2 各类型取值

| 类型 | 出现页面 | 必填字段 | 约束 |
| --- | --- | --- | --- |
| `Organization` | 全站（建议根 layout 一次） | `name` = `Hainan Flaia Industry Co., Ltd.`、`brand` = `Flaia`、`url`、`logo`、`email` = `sales@flaiafood.com`、`telephone`、`address`（沿用参考站：Room 1804, Guanhai Building, Haijingwan Garden, Longhua District / Haikou / Hainan / CN） | `logo` 用 Flaia 资产占位（D19）；`sameAs` 在社媒链接提供前**不输出**（D08） |
| `WebSite` | 首页 | `name` = `Flaia Food Ingredients`、`url`、`inLanguage` = `["en","ru","ar"]` | 本期**不做** `SearchAction`（站内无搜索） |
| `BreadcrumbList` | 除首页、404 外全部 | `itemListElement` 至少 2 级 | 层级用当前语种路径；末项不带链接 |
| `Product` | 11 个产品页 | `name`（牌号 + 本地化化学名）、`brand`、`description`、`category`、`image` | 字段只取自参考站公开的产品事实（D07 v2）；参考站未公开单价，故不输出 `offers` / `price` / `priceCurrency`；无评价体系，不输出 `aggregateRating`；不写免责声明 |
| `FAQPage` | 首页、11 个产品页（有可见 FAQ 的页面） | `mainEntity` 与页面可见问答**逐条一致** | 不得新增页面未展示的问题；不保证富结果（Google 已限制 FAQ 富结果展示） |
| `BlogPosting` | 3 篇文章 | `headline`、`datePublished`、`dateModified`、`author`（Organization）、`inLanguage`、`mainEntityOfPage` | 日期取参考站 front matter（2026-12-13/14/15） |

### 4.3 实现要求

- 统一用 JSON-LD，`<script type="application/ld+json">`；多类型可用 `@graph` 合并，避免同一类型重复输出。
- 每个页面只输出一份 `Organization`（根布局），不随页面重复。
- 语言：`inLanguage` 用 `en` / `ru` / `ar`；`Organization.name` 用公司法定英文名，不随语种翻译。
- 面包屑文本用当前语种的导航词（Home/Главная/الرئيسية）。
- 校验：Google Rich Results Test + Schema Markup Validator；`Product` 无 offers 时只作语义标注，不期待富结果。

---

## 5. 构建期校验（建议写入 CI）

| # | 校验 | 失败处理 |
| --- | --- | --- |
| 1 | 每页 title 唯一、非空、无 `FALAIYA`、无 `.html` | 阻断构建 |
| 2 | 每页 description 唯一、非空；> 160 字符告警，> 200 字符阻断 | 告警 / 阻断 |
| 3 | 每页 H1 数量 = 1 | 阻断构建 |
| 4 | canonical 与当前 URL 完全一致 | 阻断构建 |
| 5 | hreflang 4 条、绝对地址、互相对称 | 阻断构建 |
| 6 | sitemap 条数 = 84，且 hreflang 齐全 | 阻断构建 |
| 7 | robots.txt 含 Sitemap 行且地址正确 | 告警 |
| 8 | 404 返回 HTTP 404 且 `noindex` | 阻断构建 |

---

## 6. 待 `web/` 产出后补校验

当前工作区无 `web/`，本规范为**目标态**。`web/` 可见后需逐项确认：

1. `generateMetadata()` 是否真正读取 Sanity `seo` 字段，是否存在硬编码回退。
2. `app/sitemap.ts` 是否输出 84 条且带 `xhtml:link`。
3. `robots.ts` / `robots.txt` 是否与 §3.1 一致，预览环境是否 noindex。
4. 404 是否 `notFound()` 且状态码为 404、是否输出 canonical。
5. 结构化数据是否重复输出 `Organization`、`Product` 是否误带 offers。
6. OG 图尺寸、占位图是否仍为 FALAIYA 资产（D19）。

差异逐条记入 `04-i18n-url-seo-rules.md` §7。
