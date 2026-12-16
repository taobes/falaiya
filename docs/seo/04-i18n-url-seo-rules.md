# SEO 基线 04：多语言 URL、前缀与缺失译文 404 规则

| 项目 | 内容 |
| --- | --- |
| 版本 | v1.0 |
| 日期 | 2026-12-16 |
| 依据 | 决策基线 v1（D01/D02/D03/D05/D09/D11/D15/D18）+ 2026-12-16 SEO 决策 |
| 站点 | 单域 `https://www.flaiafood.com` |
| 语种 | 英文（根路径）、俄文（`/ru/`）、阿拉伯文（`/ar/`，RTL） |

---

## 1. 站点结构（D01）

| 语种 | 前缀 | 示例 | 可索引 |
| --- | --- | --- | --- |
| 英文 EN | 无（根路径） | `https://www.flaiafood.com/products/datem` | 是 |
| 俄文 RU | `/ru/` | `https://www.flaiafood.com/ru/products/datem` | 是 |
| 阿拉伯文 AR | `/ar/` | `https://www.flaiafood.com/ar/products/datem` | 是 |
| 旧式英文前缀 | `/en`、`/en/*` | `https://www.flaiafood.com/en/products/datem` | 否（仅 301） |

硬规则：

1. **不使用** `ru.` / `ar.` 子域；`migration/301-map.csv` 与 `nginx-301.conf` 的子域方案**不作为依据**（与 D01 冲突，且 D02 已明确本项目不做旧站迁移）。
2. 三语共用同一 slug（拉丁字母）；不翻译 slug、不做拼音化。
3. 每语种 28 个内容页，合计 84；404 每语种各 1 套。

## 2. URL 规范化与重定向（D02）

| 情形 | 处理 | 状态码 | 是否作 canonical |
| --- | --- | --- | --- |
| `/en` | 301 → `/` | 301 | 否 |
| `/en/{path}` | 301 → `/{path}` | 301 | 否 |
| `/ru`（无尾斜杠） | 301 → `/ru/` | 301 | 否 |
| `/ar`（无尾斜杠） | 301 → `/ar/` | 301 | 否 |
| `/products/datem/`（多余尾斜杠） | 301 → `/products/datem` | 301 | 否 |
| `/Products/Datem`（含大写） | 301 → 小写形式 | 301 | 否 |
| `/index.html`、`/about.html` 等 `.html` | **404** | 404 | 否 |
| 带查询串（`?utm_*`、`?request=...`） | 正常响应，canonical 指向无参地址 | 200 | 去参 |
| 未知语种前缀（`/de/...`） | 404 | 404 | 否 |
| 未知路径 | 对应语种 404 | 404 | 否 |

说明：
- D02 明确「全新构建，不做旧站 301/GSC 迁移」，因此**不配置** `.html → 干净路径` 的 301；参考站旧链接一律 404。若上线后发现确有外链或收录价值，需单独上报决策，不在本期自行补 301。
- 尾斜杠策略：仅语种根带尾斜杠（`/`、`/ru/`、`/ar/`），其余路径不带；全站必须一致，避免 `/about` 与 `/about/` 双地址。
- canonical 永远指向规范化后的自身地址，不带 query。

## 3. 语言可用性与缺失译文（D03）

### 3.1 语言切换器

- 只展示**该页已发布**的语种；某语种无对应译文时，**隐藏该语言入口**，不得显示为可点链接。
- 切换器跳转到「同一 key」的目标语种页（如 `/products/datem` ↔ `/ru/products/datem`），不跳首页。
- AR 页面切换器文案用阿拉伯语，箭头方向随 RTL 镜像。

### 3.2 缺失译文的判定

- 内容为文档级 i18n（D11）：每语种一份文档。某 key 缺少某语种文档 = 缺失译文。
- 缺失译文**不生成页面、不回退英文、不做 302/301 到英文**；直接访问该语种 URL 返回该语种的 404。
- 语言切换器、hreflang、sitemap、内链**四处必须同步**：任何一处都不得指向不存在的译文页。
- 构建期校验：遍历所有内部链接与 hreflang，若目标语种文档不存在则构建失败（防止上线后 404 链）。

### 3.3 当前状态

上线时三语 28 页全量齐备（见 `01` §6），缺失译文规则为**后续新内容**预留。新增内容时须三语同时发布，或按 §3.2 隐藏语种入口。

## 4. hreflang 规则

1. 每个存在的页面输出 4 条：`en`、`ru`、`ar`、`x-default`。
2. `x-default` 恒指向英文版本。
3. 全部使用绝对地址，必须与对应页面的 canonical 完全一致。
4. 互相对称：A 页指向 B 页，B 页必须回指 A 页；构建期校验对称性。
5. 只输出**实际存在**的语种；缺译语种不输出该条（例如某新文章只有 EN/RU，则只输出 `en`、`ru`、`x-default`）。
6. 404、草稿、预览不输出 hreflang。
7. hreflang 同时出现在 HTML `<head>` 与 `sitemap.xml`（`xhtml:link`），两处内容必须一致。
8. 不使用 `en-US`、`ru-RU`、`ar-SA` 等地区码：本站按语言区分，不按国家定向（无多地区版本）。

示例（`/products/datem`）：

```html
<link rel="alternate" hreflang="en" href="https://www.flaiafood.com/products/datem">
<link rel="alternate" hreflang="ru" href="https://www.flaiafood.com/ru/products/datem">
<link rel="alternate" hreflang="ar" href="https://www.flaiafood.com/ar/products/datem">
<link rel="alternate" hreflang="x-default" href="https://www.flaiafood.com/products/datem">
```

## 5. canonical 规则（多语言场景）

- 每个语种页面**自引用** canonical，绝不跨语种指向英文。
- 不使用 `hreflang` 代替 canonical，也不使用 canonical 代替 hreflang；两者同时存在、各司其职。
- 分页/筛选若后续出现，canonical 指向自身或归一页，需单独评审；本期无此类页面。

## 6. `lang` / `dir` 与 RTL

| 语种 | `<html>` 属性 |
| --- | --- |
| EN | `lang="en"` |
| RU | `lang="ru"` |
| AR | `lang="ar" dir="rtl"` |

RTL 的 SEO 注意点：

1. H1 与 title 中「牌号 + 化学名」必须有分隔（空格/换行），参考站的 `CITREMإسترات…` 粘连必须修复（见 `01` §7）。
2. 牌号、E 号、规格数字用 `<span dir="ltr">` 或 `unicode-bidi: isolate` 包裹，避免 RTL 下数字与拉丁字母顺序错乱。
3. 面包屑分隔符、箭头图标随 RTL 镜像；`BreadcrumbList` 的 `position` 顺序不变。
4. 语言切换器在 AR 页面中不得出现英文 `EN` 之外的混合方向错位。

## 7. 404 规则（三套本地化）

| 项 | 规则 |
| --- | --- |
| 数量 | EN / RU / AR 各 1 套，共 3 套 |
| HTTP 状态 | 必须 404（Next.js `notFound()`），不得 200、不得 301/302 回英文 |
| robots | `noindex,follow` |
| canonical | 不输出 |
| hreflang | 不输出 |
| 导航 | 保留站内导航、页脚、语言切换（隐藏缺失语种） |
| 内容 | H1「Page not found / Страница не найдена / الصفحة غير موجودة」+ 首页/产品/联系三个入口 |
| 触发 | 未匹配路径、未知语种前缀、缺失译文、已移除的 `/enquiry` |

细节：

- `/enquiry` 已按决策移除：直接访问 `/enquiry`、`/ru/enquiry`、`/ar/enquiry` 均返回 404（不做 301 到 `/contact`，因为本期不做旧站重定向，且参考站该页为孤立页）。
- 404 页内的链接必须是有效页面，避免 404 → 404 链。
- 404 不得输出 sitemap 条目，也不得被内链指向。

## 8. Sitemap 与多语言

- `sitemap.xml` 同时包含三语 84 条；每条带 4 个 hreflang 交替链接（见 `02` §2）。
- 缺失译文不入 sitemap；新增语种时 sitemap 自动随文档数量变化。
- 不按语种拆分 sitemap（84 条远低于上限）。

## 9. GSC 配置（D15 约束）

1. 使用 **域名属性**（Domain property）+ Cloudflare DNS TXT 验证；不注入脚本、不使用 Cookie，符合 D15。
2. 提交 `sitemap.xml` 一次即可覆盖三语。
3. 「国际定向」报告用于检查 hreflang 错误；上线后第 2 周首查。
4. 本期**不接入 GA4 / gtag / Cookie 同意工具**（D15）；如需行为分析，另行决策后再实施。
5. 收录监测：每周查「页面 › 已编入索引」与「未被编入索引」原因；重点核对 84 条是否全部编入、404 是否被排除。

## 10. 验收清单（多语言 SEO）

| # | 检查 | 期望 |
| --- | --- | --- |
| 1 | 三语各抽 5 页访问 | 200，lang/dir 正确 |
| 2 | `/en`、`/en/about` | 301 到 `/`、`/about` |
| 3 | `/ru`、`/ar` | 301 到 `/ru/`、`/ar/` |
| 4 | 任意 `.html` | 404 |
| 5 | 每页 hreflang | 4 条、对称、与 canonical 一致 |
| 6 | 每页 canonical | 自引用、无 query、无 `.html` |
| 7 | 隐藏语言入口 | 人为删除某 RU 文档后，EN 页语言切换不出现 RU，直接访问 `/ru/...` 得 RU 404 |
| 8 | 404 | 返回 404、noindex、无 canonical/hreflang |
| 9 | sitemap | 84 条、hreflang 齐全、无 404 |
| 10 | GSC | 域名属性验证通过、sitemap 已提交 |

## 11. 待 `web/` 产出后补校验

当前工作区无 `web/`，本节规则为目标态。`web/` 可见后需核对：

1. 是否存在 `/en` 路由残留（`app/[locale]` 的 locale 列表是否含 `en`）。
2. 中间件重定向是否覆盖 §2 全部情形，是否存在重定向链/循环。
3. `notFound()` 是否按 locale 渲染对应 404，是否误回退英文。
4. hreflang 是否按「文档是否存在」动态生成，是否与 sitemap 一致。
5. `lang` / `dir` 是否随 locale 正确输出，AR 是否 `dir="rtl"`。
6. 语言切换器是否隐藏缺失语种。
7. 内链是否存在指向 `.html` 或 `/enquiry` 的残留。

发现的差异逐条记录在此处，并标明「待修 / 已修 / 需决策」。
