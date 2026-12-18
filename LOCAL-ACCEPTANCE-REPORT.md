# Flaia 本地验收报告（完整轮）

- 分支：`feat/language-switcher-pill`
- 验收起点：`d67d853`
- 修复提交：`be1e3f7`（仅本次验收确认的两个 P1 缺陷）
- 日期：2026-12-18
- 范围合规：未 push、未合并 main、未改动部署/DNS/Vercel 配置；Sanity 只读，未写入任何数据。

## 0. 结论

**结论：带已知项可交付。**

- 8 个验收域全部执行完毕：路由/SEO、链接与资源、D20 交互、询盘表单、响应式、视觉回归、CMS/Studio、控制台与安全。
- 缺陷：发现并修复 2 个 P1（均由本项目代码引入），**无未修复 P0/P1**。
- 已知项 8 条（内容/法务/参考站 1:1/安全头建议），均需用户或后续阶段决策，本轮按规定未自行修改。
- 上一轮记录的“首页/关于页 ≤430 横向滚动”**未复现**（EN/RU/AR 在 320/390/430 均为 0px 溢出）。

## 1. 环境与构建

| 项 | 值 |
| --- | --- |
| 工作区 | `/workspace/falaiya-tx3umhdh`，Next.js 应用在 `web/` |
| 依赖 | `npm ci`（1069 packages） |
| 构建 | `NODE_OPTIONS=--use-env-proxy SANITY_PROJECT_ID=r6l7lo43 SANITY_DATASET=production NEXT_PUBLIC_SANITY_PROJECT_ID=r6l7lo43 NEXT_PUBLIC_SANITY_DATASET=production NEXT_PUBLIC_SITE_URL=https://www.flaiafood.com npm run build`，exit 0 |
| 生产服务 | `PORT=3100`（`ENQUIRY_MAIL_PROVIDER=mock`）、`PORT=3101`（无 provider，用于 502）、`PORT=3102` dev（mock，`ENQUIRY_ALLOWED_ORIGINS=http://localhost:3102,http://127.0.0.1:3102`） |
| 浏览器 | `/opt/google/chrome/chrome`（Playwright 1.66） |
| Sanity | `r6l7lo43/production`，公共读，无 token |

证据脚本与输出：`web/tests/audit/local-acceptance/`（`scripts/` 为可复跑脚本，其余为 JSON/Markdown/截图）。

## 2. 决策对照表（D01–D20）

| 决策 | 本轮实现/验证方式 | 结果 |
| --- | --- | --- |
| D01 单域 `/`、`/ru/`、`/ar/` | 84 个 URL 抓取，三语根路径均 200 | Pass |
| D02 干净路径；`/en*` 仅 301 | 8 条 `/en` 跳转全部 301 且目标匹配；174 条内链 0 条 `.html`；sitemap 0 条 `.html` | Pass |
| D03 阿语 RTL、缺译 404 | `/ar*` 全部 `dir="rtl"`；AR 404 为 404+noindex；当前数据无缺译，隐藏语言入口逻辑未被触发 | Pass（缺译场景本轮不适用） |
| D04 品牌/公司/邮箱 | 261 条 mailto 全部 `@flaiafood.com`；页脚地址/电话与参考站一致 | Pass |
| D05 参考站文案为底稿 | 视觉/DOM 对比基线为品牌与 D07 归一化后的参考站；文案差异仅见已知项 | Pass |
| D06 俄/阿译稿直接发布 | RU/AR 各 28/28 页有 CMS 文档并渲染 | Pass |
| D07 去掉免责声明 | 84 页文本扫描免责声明句式，0 处真实命中（RU 2 处“справочн”为正文“参考图/参考描述”） | Pass |
| D08 通用图 + 社交占位 | 32 个图片 URL 全部 200；社交链接为不可点击 `span.is-pending` | Pass |
| D09 Next.js + TS + Tailwind；SSG/ISR | 构建设置：`next build` 全量 SSG + `revalidate`；`next.config.ts`/`package.json` | Pass |
| D10 site.css 1:1 + DOM | `styles/site.css` 未改动；420 例 DOM 对比页头以下仅 `img` 属性差异（CMS 图片/alt） | Pass（D20 为已批例外） |
| D11 Sanity 文档级 i18n | 84/84 页能取到 CMS 文档（page/productCategory/blogPost），渲染标题 = CMS 标题 | Pass |
| D12 项目归属/角色 | 需客户 Organization 权限，本轮本地不可验证 | 未验证（环境限制） |
| D13 Presentation + Draft Mode | `/api/draft`、`/api/disable-draft` 路由存在；未做可视化编辑联调 | 未验证（不在本轮范围） |
| D14 `/api/enquiry` 全链路 | API 25 项状态矩阵 + 浏览器 15 项交互全部通过；`mock` 在生产环境固定 503 | Pass |
| D15 本期无分析/Cookie | 4 个页面响应 0 个 `Set-Cookie`，HTML 0 处分析脚本，代码 0 处 `localStorage/cookie` 写入 | Pass |
| D16 部署/回滚 | 本轮明确不部署 | 不适用 |
| D17 视觉回归 | 420 例重跑；页头差异单列；页头以下新增差异 0；已知 9 页 1–9px 保留 | Pass（12 页人工签字仍待执行） |
| D18 84 内容页 + 404 | 84/84 返回 200；404 用例 5 条（仓库脚本 7 条）均 404+noindex | Pass |
| D19 品牌图形 | `falaiya-logo.webp` 与 4 个 favicon 正常引用；文案仍为 Flaia（已知不一致，见 K1） | Pass（已知项） |
| D20 语言切换器胶囊 | 3 语 × 2 视口的几何与键盘/鼠标交互全部通过；AR 镜像正确 | Pass |

## 3. 分项结果

### 3.1 全站路由与 SEO — Pass

- 84 个内容 URL 全部 200；每页标题、描述在各自语言内唯一。
- canonical：84/84 自指向 `https://www.flaiafood.com...`，无 `/en` 前缀。
- hreflang：每页 4 条（en/ru/ar/x-default），目标正确。
- H1：84/84 恰好 1 个且非空；`lang` 与 `dir` 正确（AR 为 rtl）。
- `/en`、`/en/`、`/en/about`、`/en/products/gms`、`/en/contact?product=gms`、`/en/ru/about` 等 8 条全部 301 到对应根路径（含查询串）。
- 404：`/__missing__`、`/ru/__missing__`、`/ar/__missing__`、`/ru/products/__missing__`、`/ar/blog/__missing__` 均为 404 + `noindex`，无 canonical/hreflang，H1 与本地化首页链接正确。
- `sitemap.xml`：84 条 `<loc>` + 336 条 hreflang alternate，无 `/en`、无 `.html`。
- `robots.txt`：200，`Allow: /`，`Disallow: /api/`、`/studio/`，Sitemap 指向正式域名。
- 仓库脚本 `npm run test:routes` 同时通过：`84 content URLs, 4 redirects, 7 localized 404 cases`。

证据：`web/tests/audit/local-acceptance/routes-seo.{json,md}`

### 3.2 链接与资源 — Pass（1 项已知）

- 84 页共 4332 个内链出现、174 个唯一内链，跟随重定向后全部 200，**0 坏链**。
- 内链中 0 条 `.html`、0 条 `/en`。
- 261 个 mailto 全部为 `@flaiafood.com`；174 个 tel 链接格式正常。
- 32 个唯一图片 URL（Sanity CDN + 本地 assets）全部 200 且 `content-type: image/*`，0 坏图。
- alt：修复后 **0 个缺失 alt**；仍有 54 个 `alt=""`（6 张唯一装饰图，与参考站一致）→ 已知项 K2。

证据：`web/tests/audit/local-acceptance/links-assets.{json,md}`

### 3.3 D20 语言切换器交互 — Pass

3 语言 × 桌面 1440 / 移动 390，共 6 组：

- 桌面显示当前语言全名（English / Русский / العربية），移动显示短码（EN/RU/AR）；`aria-label` 为本地化“Language”。
- 点击展开、`Enter` 展开、`Space` 展开；`Esc` 关闭并把焦点交回触发器；点击外部关闭；展开后焦点进入菜单当前项。
- 当前项 `aria-current="true"` 且 href 等于该语言根路径；选项 3 个。
- 触发器高度 44px；逻辑结束侧安全边距 12px；菜单在 6 组配置下均未越界（水平/垂直）。
- 选择其他语言后 URL 正确跳转、菜单关闭、`dir` 随语言切换（AR 进入 rtl、离开恢复）。
- AR 下分割线、安全边距、菜单锚点均镜像。

证据：`web/tests/audit/local-acceptance/d20-interactions.{json,md}`、`screenshots/d20-*.png`

### 3.4 询盘表单 — Pass

API（dev mock + 生产 mock + 无 provider 生产三套服务）：

- 25/25 通过：200 成功（`enq_` 引用、`status=sent`）、蜜罐 200 且 `status=accepted`（不发信）、400（邮箱、consent 字段错误）、403 Origin、415 Content-Type、413 超大报文、429（第 11 次触发，带 `Retry-After`）、503（生产 + mock 保护，无引用）、502（邮件失败 + 兜底引用）、OPTIONS 204。

浏览器（dev，mock 邮件，无真实发信）：

- 15/15 通过：空必填与未勾选 consent 被原生校验拦截（无请求发出）；400 展示 `role=alert` + `aria-invalid` + 字段文案；提交中 `aria-busy=true`、按钮禁用、文案变“Sending…”；成功后 `role=status`、显示 `enq_...` 引用、表单重置、按钮恢复；429 倒计时期间禁用并恢复；502 保留输入并显示兜底引用；503 显示不可用提示；真实 dev 成功返回 `enq_`；蜜罐提交返回成功形状；AR 表单 RTL 且字段一致。
- 控制台另有 4 条 `Failed to load resource`（400/429/502/503），为模拟响应的浏览器网络日志，非 JS 错误。

隐私页一致性：隐私页说明“表单提交到本网站服务器并转交销售邮箱、不设 Cookie、不存浏览器、不接分析服务”，与实现一致；法务措辞仍待审（K3）。

证据：`web/tests/audit/local-acceptance/enquiry-api.{json,md}`、`enquiry-form-ui.{json,md}`、`screenshots/form-*.png`

### 3.5 响应式（9 个宽度）— Pass

320/360/390/430/601/834/1001/1024/1440 × 7 个页面 × 3 语言 = 189 次测量：

- **页面级横向溢出：0 处**；页头、页脚、语言切换器几何异常 0 处；语言切换器结束侧间距均 ≥12px；`header` 高度正常。
- 产品筛选条、`.table-scroll`（表格自身横向滚动）、页脚在各宽度均未撑破视口。
- 上一轮记录的首页/关于页在 ≤430 的正文横向滚动**未复现**：`/`、`/about`、`/ru`、`/ru/about`、`/ar`、`/ar/about` 在 320/390/430 的 `scrollWidth == clientWidth`，无超宽元素。
- 修复前 `/ar/contact` 在所有宽度出现 `scrollWidth = 视口 + 9999px`（蜜罐 `left:-9999px` 在 RTL 下撑开滚动区），修复后归零（见 4.2）。

证据：`web/tests/audit/local-acceptance/responsive.{json,md}`、`screenshots/responsive-*.png`

### 3.6 视觉回归（420 例）— Pass

28 页 × 3 语言 × 5 视口 = 420：

- 420/420 存在像素差异，均位于页头：D20 胶囊切换器（`details` → `button`，设计已批）与 D19 Logo `alt`（Flaia → FALAIYA）。
- 页头以下：**383 例 0 像素差异；37 例仅 1–9 像素**，且全部落在已知的首页/关于/质量页 9 个页面（每语言 3 页），与 D20 之前的计数一致 → **页头以下新增差异为 0**。
- DOM 对比：页头以下共 1950 条差异，全部为 `img` 的属性（`src`/`width`/`height`/`alt`，30 条含 `class`），即 CMS 图片地址与 D19/D08 图片差异；无标签结构、无文本、无类名结构变化。
- 高度差全部为 0（420/420），无布局位移。
- 说明：参考站基线已做品牌归一化与 D07 免责声明剔除，因此这些页头差异属于 D20/D19 预期差异。

证据：`web/tests/visual/inner/results.json`、`summary.md`、`diffs/`；分类结果 `web/tests/audit/local-acceptance/visual-below-header.json`、`visual-classification.json`

### 3.7 CMS / Studio — Pass

- 文档数量：`page` 若干、`productCategory`、`blogPost`、`productFamily`、`siteSettings` 均可读；84 个内容页 **EN 28/28、RU 28/28、AR 28/28** 均有对应 CMS 文档。
- 渲染标题与 CMS 文档标题逐字一致（产品 gms、应用 bakery、博客 choosing-food-emulsifiers），证明走 CMS 渲染而非 fallback。
- 字段完整性：产品 `gms`（title/slug/metaDescription/sections/familyKeys）、应用 `bakery`（title/slug/metaDescription/sections）、博客 `choosing-food-emulsifiers`（title/slug/excerpt/publishedAt/categoryKey/metaDescription/body）均完整。
- `/studio` 返回 200。
- 全程只读，未创建/修改任何文档。

证据：`web/tests/audit/local-acceptance/cms-coverage.{json,md}`

### 3.8 控制台 / 运行时 / 安全 — Pass（安全头为建议）

- 5 个页面（首页、产品、博客、博客文章、联系）× 3 语言 = 15 次加载：**0 个 JS 异常、0 条 console error、0 张坏图、0 个缺失 alt、每页 1 个 H1、0 横向溢出**。
- 仓库无 token/密钥：仅 `.env.example` 占位；`git grep` 未发现 `sk_live_`、`re_...`、`ghp_`、私钥等。
- 响应头现状：无 CSP、HSTS、`X-Content-Type-Options`、`Referrer-Policy`、`Permissions-Policy`、`X-Frame-Options`，且暴露 `X-Powered-By: Next.js` → 建议项 K7（本轮未改）。
- 中间件会输出 `Link` hreflang 头，协议取自请求（本地为 `http://`）；HTML 内 canonical/hreflang 均为 https，需在 Vercel 确认 `x-forwarded-proto=https`（K6）。

证据：`web/tests/audit/local-acceptance/console-runtime.{json,md}`

## 4. 缺陷与修复

### 4.1 已修复 P1：CMS 图片缺少 `alt` 属性（无障碍）

- 现象：18 个页面共 54 个 `<img>` 完全没有 `alt` 属性（仅 `src/loading/width/height`），屏幕阅读器会朗读文件名；参考站对应图片为 `alt=""`。
- 根因：`attrs()` 跳过空字符串，`renderImage()` 把空 alt 交给它，属性被整体丢弃。
- 修复：`web/lib/sanity/render/html.ts` 中 `renderImage()` 始终输出 `alt`（无文案时为 `alt=""`）。
- 验证：复跑链接/资源审计，缺失 alt 0；浏览器运行时检查 15 次加载缺失 alt 0。

### 4.2 已修复 P1：阿语联系页被蜜罐撑出 9999px 横向滚动区（RTL）

- 现象：`/ar/contact` 在 320–1440 全部宽度下 `documentElement.scrollWidth = 视口 + 9999`（`/contact`、`/ru/contact` 正常）。
- 根因：D14 蜜罐容器使用 `position:absolute;left:-9999px`；LTR 下负向左偏移不计入滚动宽度，RTL 下会计入。
- 修复：`web/lib/sanity/render/templates.ts` 与兜底内容生成器 `web/scripts/lib/content-transform.mjs` 改为 clip/sr-only 隐藏（`clip:rect(0 0 0 0);clip-path:inset(50%)` 等），并重新生成 `content/pages/{en,ru,ar}.json`。
- 验证：复跑 189 次响应式测量，溢出 0；蜜罐仍能被提交（表单测试蜜罐步骤通过）；视觉回归页头以下无新增差异。

提交：`be1e3f7 fix(a11y/rtl): emit alt on CMS images and hide the enquiry honeypot without RTL overflow`

## 5. 已知项（本轮未修改，需决策）

| 编号 | 级别 | 内容 | 建议 |
| --- | --- | --- | --- |
| K1 | P2 | 54 个 `alt=""`（6 张唯一装饰图，与参考站一致） | 客户提供语义 alt 后在 CMS 补齐（D08/D11） |
| K2 | P2 | 隐私页称“uses locally stored assets”，实际图片走 `cdn.sanity.io` | 法务审阅时改为“图片由内容分发网络提供”，属内容变更需批准 |
| K3 | 信息 | 首页/关于 ≤430 横向滚动已不可复现（0px） | 视为已消除；后续视觉基线可移除该已知项 |
| K4 | P2 | 9 个页面（首页/关于/质量 ×3 语言）仍有 1–9px 页头以下差异 | 与 D20 前一致，非新增；人工签字时确认可接受 |
| K5 | P2 | `npm run test:enquiry` 仍在第 6 次请求断言 429，而默认限流为 10 次/10 分钟 | 测试脚本与配置不一致，建议改为 11 次或显式设置 `ENQUIRY_RATE_LIMIT_MAX=5`（本轮未改，验收用 11 次实测 429 通过） |
| K6 | P2 | 中间件 `Link` hreflang 头协议取自请求，本地为 http | 部署后在 Vercel 验证 `x-forwarded-proto`，必要时关闭 `alternateLinks` 仅保留 HTML hreflang |
| K7 | P2 | 缺少 CSP/HSTS/X-Content-Type-Options/Referrer-Policy/Permissions-Policy/X-Frame-Options，暴露 `X-Powered-By` | 部署阶段统一在 `next.config.ts` 或 Cloudflare 增加 |
| K8 | P2 | consent 文案沿用参考站：`the<a>privacy notice</a>and` 缺空格，渲染为“theprivacy noticeand” | 属参考站 1:1 文案（D05/D10），需用户批准后修正 |

## 6. 剩余风险

1. **部署后仍会 503**：当前生产构建按 D14 用 `ENQUIRY_MAIL_PROVIDER=mock` 保护，`/api/enquiry` 固定 503；上线前必须配置 Resend/SMTP 与 `RESEND_API_KEY` 等环境变量，否则询盘不可用。
2. **限流为单实例内存**：Vercel 多实例下 10 次/10 分钟不是分布式保证，需换共享存储（代码注释已说明）。
3. **图片全部依赖 cdn.sanity.io**：本轮 32 个 URL 均 200，但上线后需监控 CDN 可用性与 `next/image` remotePatterns 之外的新域名。
4. **D12/D13 未验证**：Sanity 组织归属、角色、Presentation/Draft Mode 需在客户组织环境确认。
5. **人工签字未完成**：D17 要求的 12 个关键页签字需由团队/客户在看片包上完成，本报告只提供 420 例机器比对结果。
6. **工作区存在未提交的视觉基线产物**：`web/tests/visual/inner/` 下 420 张 diff 掩码、`results.json`、`summary.md` 已被本轮重跑覆盖但未提交；如需保留请单独提交，不需要可 `git checkout -- web/tests/visual/inner` 还原。

## 7. 复现与证据索引

```bash
# 构建与启动
cd web
NODE_OPTIONS=--use-env-proxy SANITY_PROJECT_ID=r6l7lo43 SANITY_DATASET=production \
NEXT_PUBLIC_SANITY_PROJECT_ID=r6l7lo43 NEXT_PUBLIC_SANITY_DATASET=production \
NEXT_PUBLIC_SITE_URL=https://www.flaiafood.com npm run build
ENQUIRY_MAIL_PROVIDER=mock PORT=3100 npm run start

# 路由/SEO/链接/响应式/D20/表单/CMS/控制台
node tests/audit/local-acceptance/scripts/audit-seo.mjs
NODE_OPTIONS=--use-env-proxy node tests/audit/local-acceptance/scripts/audit-links.mjs
CHROME_PATH=/opt/google/chrome/chrome node tests/audit/local-acceptance/scripts/d20-interactions.mjs
CHROME_PATH=/opt/google/chrome/chrome node tests/audit/local-acceptance/scripts/audit-responsive.mjs
node tests/audit/local-acceptance/scripts/audit-enquiry-api.mjs
CHROME_PATH=/opt/google/chrome/chrome node tests/audit/local-acceptance/scripts/audit-enquiry-form.mjs
NODE_OPTIONS=--use-env-proxy node tests/audit/local-acceptance/scripts/audit-cms.mjs
CHROME_PATH=/opt/google/chrome/chrome node tests/audit/local-acceptance/scripts/audit-console.mjs

# 420 例视觉回归
CHROME_PATH=/opt/google/chrome/chrome npm run test:visual:inner
```

| 证据 | 路径 |
| --- | --- |
| 路由与 SEO | `web/tests/audit/local-acceptance/routes-seo.json` / `.md` |
| 链接与资源 | `web/tests/audit/local-acceptance/links-assets.json` / `.md` |
| D20 交互 | `web/tests/audit/local-acceptance/d20-interactions.json` / `.md` |
| 询盘 API | `web/tests/audit/local-acceptance/enquiry-api.json` / `.md` |
| 询盘表单 UI | `web/tests/audit/local-acceptance/enquiry-form-ui.json` / `.md` |
| 响应式 | `web/tests/audit/local-acceptance/responsive.json` / `.md` |
| 视觉回归分类 | `web/tests/audit/local-acceptance/visual-below-header.json`、`visual-classification.json` |
| 视觉回归原始结果 | `web/tests/visual/inner/results.json`、`summary.md`、`diffs/` |
| CMS | `web/tests/audit/local-acceptance/cms-coverage.json` / `.md` |
| 控制台/运行时 | `web/tests/audit/local-acceptance/console-runtime.json` / `.md` |
| 截图 | `web/tests/audit/local-acceptance/screenshots/` |
