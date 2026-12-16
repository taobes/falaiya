# SEO 基线 03：关键词与 URL 映射

| 项目 | 内容 |
| --- | --- |
| 版本 | v1.0 |
| 日期 | 2026-12-16 |
| 依据 | 决策基线 v1（D01/D02/D03/D05/D07/D15/D18）+ 2026-12-16 SEO 决策 |
| 站点 | `https://www.flaiafood.com`，英文根路径 + `/ru/` + `/ar/` |
| 关键词语言 | 英文（主站）；RU/AR 复用同一 URL 结构，关键词随译稿本地化，不另建 URL |

## 0. 方法与边界

- 本表为**意图地图**，不附搜索量：本期无付费关键词工具授权，GSC/GA4 也未接入（D15）。任何数字都需上线后用 GSC 查询数据校准，**不编造 volume / KD**。
- 关键词只做白帽：每页 1 个主词 + 2–4 个自然变体，不在 title/description 堆砌，不造桥页。
- 只使用已核实事实（D07）：**未确认**「自有工厂 / 产能 / 认证」前，不使用 `manufacturer`、`factory`、`halal`、`kosher`、`non-GMO`、`ISO`、`FSSC` 等词作为卖点或关键词。
- RU/AR 不新增独立关键词页；同一 key 复用同一 slug（拉丁字母），避免三套 slug 维护与 hreflang 错配。

## 1. 产品线关键词地图（11 页）

| 页面 | URL | 主关键词 | 自然变体 / E 号 | 搜索意图 | 优先级 | 落点 |
| --- | --- | --- | --- | --- | --- | --- |
| GMS | `/products/gms` | GMS emulsifier | mono- and diglycerides, E471, glycerol monostearate supplier | 选型 / 采购 | P0 | title「GMS — Mono- and Diglycerides…」；H1 两段；首段说明 bakery / frozen dessert / fat 三类用途 |
| DATEM | `/products/datem` | DATEM emulsifier | E472e, diacetyl tartaric acid esters, dough strengthener | 选型 / 采购 | P0 | title 已含化学名；首段聚焦 dough strength / gas retention |
| SSL | `/products/ssl` | SSL emulsifier | sodium stearoyl lactylate, E481, bread emulsifier | 选型 / 采购 | P0 | title「SSL — Sodium Stearoyl Lactylate」；首段聚焦 flour / dough handling |
| CSL | `/products/csl` | CSL emulsifier | calcium stearoyl lactylate, E482 | 选型 / 采购 | P1 | 与 SSL 交叉内链，说明差异 |
| PGPR | `/products/pgpr` | PGPR | polyglycerol polyricinoleate, E476, chocolate flow emulsifier | 应用问题 → 采购 | P0 | 首段聚焦 chocolate flow / demoulding，链到巧克力应用页 |
| PGE | `/products/pge` | PGE emulsifier | polyglycerol esters of fatty acids, E475 | 选型 / 采购 | P1 | 强调 grade-dependent，引导提供工艺条件 |
| PGMS | `/products/pgms` | PGMS emulsifier | propylene glycol esters, E477, cake / aerated systems | 选型 / 采购 | P1 | 链到 bakery 与 dairy 应用页 |
| CITREM | `/products/citrem` | CITREM | E472c, citric acid esters of mono- and diglycerides | 选型 / 采购 | P2 | 低竞争长尾，保持事实性描述 |
| Sugar esters | `/products/sugar-esters` | sucrose esters | E473, sugar esters emulsifier | 选型 / 采购 | P1 | 首段强调 HLB / ester composition |
| Lecithin | `/products/lecithin` | soy lecithin | E322, soya lecithin supplier | 选型 / 采购 | P0 | 与 chocolate / bakery 应用页互链 |
| GML | `/products/gml` | glycerol monolaurate | GML, monolaurin | 成分检索 | P2 | 不给独立 E 号（属单甘酯类），避免错误标注 |

## 2. 应用场景关键词地图（7 页）

| 页面 | URL | 主关键词 | 自然变体 | 意图 | 优先级 |
| --- | --- | --- | --- | --- | --- |
| 应用总览 | `/applications` | food emulsifier applications | emulsifier by application | 浏览 / 导航 | P1 |
| Bakery | `/applications/bakery` | bakery emulsifiers | bread emulsifier, cake emulsifier, frozen dough emulsifier | 问题 → 选型 | P0 |
| Dairy & Ice Cream | `/applications/dairy` | ice cream emulsifier | dairy emulsifier, emulsion stability ice cream | 问题 → 选型 | P0 |
| Chocolate & Confectionery | `/applications/chocolate` | chocolate emulsifier | PGPR chocolate, chocolate viscosity, coating emulsifier | 问题 → 选型 | P0 |
| Beverages & Creamer | `/applications/beverages` | beverage emulsifier | coffee creamer emulsifier, dispersion stability | 问题 → 选型 | P1 |
| Fats & Oils | `/applications/fats` | margarine emulsifier | shortening emulsifier, fat blend emulsifier | 问题 → 选型 | P1 |
| Noodles & Flour Products | `/applications/noodles` | noodle emulsifier | flour improver, instant noodle emulsifier | 问题 → 选型 | P2 |

## 3. 核心与信任页（5 页 + 列表页）

| 页面 | URL | 主关键词 | 说明 | 优先级 |
| --- | --- | --- | --- | --- |
| 首页 | `/` | food emulsifiers | 品牌词 + 品类词；承载全站最强内链 | P0 |
| 产品列表 | `/products` | food emulsifier product range | 聚合 11 个牌号，作为产品页枢纽 | P0 |
| 关于 | `/about` | Flaia food ingredients | 品牌词；E-E-A-T 载体（公司、地址、角色） | P1 |
| 质量与供应 | `/quality` | food emulsifier quality and supply | 只写可核实的流程（规格、文件申请、样品、包装） | P1 |
| 联系 | `/contact` | food emulsifier quotation | 询盘合并页（原 enquiry 并入）；含样品 / 文件 / 报价三类入口 | P0 |
| 博客列表 | `/blog` | food emulsifier guide | 内容枢纽 | P1 |
| 隐私 | `/privacy` | — | 法务页，不做关键词，`index,follow` 保持（D15 审阅后定） | P2 |

## 4. 博客关键词（已发布 3 篇 + 规划池）

| 状态 | 文章 | URL | 主关键词 | 意图 |
| --- | --- | --- | --- | --- |
| 已发布 | Choosing a food emulsifier | `/blog/choosing-food-emulsifiers` | how to choose a food emulsifier | 认知 / 比较 |
| 已发布 | Preparing a bakery emulsifier evaluation | `/blog/bakery-emulsifier-evaluation` | bakery emulsifier trial | 评估 / 打样 |
| 已发布 | What to include in a quotation request | `/blog/preparing-an-emulsifier-quotation` | emulsifier quotation request | 采购准备 |
| 规划 | GMS vs DATEM：差异与选用 | 待定 | GMS vs DATEM | 比较 |
| 规划 | 食品乳化剂 E 号速查 | 待定 | emulsifier E numbers list | 信息 |
| 规划 | 为什么巧克力里要用 PGPR | 待定 | why PGPR in chocolate | 问题 |
| 规划 | 冰淇淋乳化剂怎么选 | 待定 | ice cream emulsifier selection | 问题 |
| 规划 | 乳化剂询盘里供应商最想知道的 6 件事 | 待定 | emulsifier supplier enquiry | 采购 |

规划文章**未上线**，不得提前写入 sitemap 或内链。上线前需单独过选题与事实核对（D07）。

## 5. 旧 URL → 新 URL 映射（84 条）

说明：D02 明确本项目**不做旧站 301/GSC 迁移**，因此本表**不是 301 配置表**，仅用于内容迁移与自查；`migration/301-map.csv` 不作为依据（其为旧站 PbootCMS + 子域方案，与 D01 冲突）。

| 页面 | 旧 URL（参考站） | 新 URL（EN） | 新 URL（RU/AR 前缀） |
| --- | --- | --- | --- |
| 首页 | `/index.html` | `/` | `/ru/`、`/ar/` |
| 关于 | `/about.html` | `/about` | `/ru/about`、`/ar/about` |
| 产品列表 | `/products.html` | `/products` | `/ru/products`、`/ar/products` |
| 产品详情 ×11 | `/product-{grade}.html` | `/products/{grade}` | `/ru/products/{grade}`、`/ar/products/{grade}` |
| 应用列表 | `/applications.html` | `/applications` | `/ru/applications`、`/ar/applications` |
| 应用详情 ×6 | `/application-{name}.html` | `/applications/{name}` | `/ru/applications/{name}`、`/ar/applications/{name}` |
| 博客列表 | `/blog.html` | `/blog` | `/ru/blog`、`/ar/blog` |
| 博客文章 ×3 | `/blog-{slug}.html` | `/blog/{slug}` | `/ru/blog/{slug}`、`/ar/blog/{slug}` |
| 质量与供应 | `/quality.html` | `/quality` | `/ru/quality`、`/ar/quality` |
| 联系 | `/contact.html` | `/contact` | `/ru/contact`、`/ar/contact` |
| 隐私 | `/privacy.html` | `/privacy` | `/ru/privacy`、`/ar/privacy` |
| 询盘 | `/enquiry.html` | **已移除**，并入 `/contact` | 同左 |

`{grade}` = citrem / csl / datem / gml / gms / lecithin / pge / pgms / pgpr / ssl / sugar-esters
`{name}` = bakery / beverages / chocolate / dairy / fats / noodles
`{slug}` = bakery-emulsifier-evaluation / choosing-food-emulsifiers / preparing-an-emulsifier-quotation

统一规则：
- 三语共用同一 slug（拉丁字母），不翻译 slug，避免 hreflang 与内链错配。
- 全站不使用 `.html`；带 `.html` 的请求返回 404（按 D02 不做旧站 301）。
- 语种根唯一入口：`/`、`/ru/`、`/ar/`；`/en` 与 `/en/*` 仅 301（见 `04` §2）。

## 6. 内链矩阵

| 来源 | 必须指向 | 目的 |
| --- | --- | --- |
| 首页 | 11 个产品页（现有产品卡片）+ 6 个应用页 + `/contact` | 权重下沉、转化 |
| 产品列表 | 11 个产品页 | 枢纽页分发 |
| 每个产品页 | 2–3 个相关应用页 + `/products` + `/contact` | 语义关联 |
| 每个应用页 | 3–5 个相关产品页 + `/applications` + `/contact` | 反向关联 |
| 博客文章 | 相关产品页 + 相关应用页 + `/contact` | 内容导流 |
| 全站页脚 | `/about`、`/quality`、`/contact`、`/privacy` | 信任与法务 |
| 面包屑 | 上级页 | 结构与 `BreadcrumbList` 一致 |

锚文本规则：用描述性短语（如 `DATEM for dough strength`），不使用 `click here`；同一目标页在全站的锚文本可有 2–3 种变体，不做精确匹配堆砌。

## 7. 上线后校准（D15 约束下）

1. 上线即配置 **GSC 域名属性**（DNS TXT 验证，不使用 Cookie/脚本，符合 D15）；提交 `sitemap.xml`。
2. GA4 本期不接入（D15）；如需行为数据，另行决策。
3. 上线后第 2、4、8 周各拉一次 GSC「查询」报表，按本表主关键词核对曝光/点击，据此调整 title 与内链顺序。
4. 只改 metadata 与内链，不改正文（D05）；如需改正文，走内容评审。
5. 优先级 P0 页面（首页、产品列表、GMS/DATEM/SSL/PGPR/Lecithin、Bakery/Dairy/Chocolate、联系）优先做收录与内链检查。
