# 已知项关闭报告（KNOWN-ITEMS-CLOSURE）

- 分支：`feat/language-switcher-pill`
- 起点：`f41cb94`（工作区快照，上一轮两个 P1 修复已包含在此提交）
- 本轮提交：**`a0288ba`**（安全响应头 + 限流断言修正）
- 日期：2026-12-18
- 约束遵守：未 push、未部署、未写 CMS 数据、未改参考站 1:1 视觉、未使用假 Resend key。

## 0. 结论

| # | 已知项 | 状态 | 摘要 |
| --- | --- | --- | --- |
| 1 | 54 个 `alt=""` 装饰图 | **Accepted** | 位于 `aria-hidden` 卡片链接内、产品名由标题文本承载，`alt=""` 符合 WCAG 1.1.1，不改 |
| 2 | 隐私页“locally stored assets”措辞 | **Blocked** | 文案在 Sanity 文档内，写 CMS 被禁止；已给出三语替换文本，待 CMS 编辑执行 |
| 3 | 9 页 1–9px 视觉差异 | **Accepted** | 差异点落在 Sanity 图片派生图上，属重采样/抗锯齿噪声，0 布局位移，不追像素 |
| 4 | `test:enquiry` 限流断言过期 | **Fixed** | 断言改为按 `ENQUIRY_RATE_LIMIT_MAX`（默认 10）取第 11 次，套件跑通 |
| 5 | `Link` hreflang 头协议 | **Accepted** | 带 `x-forwarded-proto: https` 时输出 https（Vercel 生产行为），无需改代码 |
| 6 | 基础安全响应头 | **Fixed** | 新增 3 个头 + 关闭 `X-Powered-By`；生产加 HSTS；CSP 按约定不做 |
| 7 | consent 文案缺空格 | **Blocked** | 缺空格来自 CMS 字段拼接，修法会改变 1:1 文本渲染，先给两种修法与 diff |
| 8 | D12/D13、真实 Resend/SMTP、Redis 限流 | **Blocked** | 需凭据/客户环境/付费选型，已列清所需输入与成本 |

统计：**Fixed 2、Accepted 3、Blocked 3**；无新增代码缺陷。

## 1. 逐条说明

### 1.1 `alt=""` 装饰图 — Accepted

- 6 张唯一图片（18 个应用页渲染），均位于 `product-card` 内：
  - 外层 `<a aria-hidden="true" href="/products/gms">` 已对辅助技术隐藏；
  - 图片旁有 `<span class="image-caption">Catalogue image</span>`，卡片标题（`h3`）给出产品名；
  - 同一卡片组内其它产品图带 `alt="DATEM catalogue reference image"` 等，说明 CMS alt 字段存在，空值是有意为之。
- 结论：图片冗余于文本，`alt=""` 是 WCAG 正确写法；若强行填写产品名会造成标题重复朗读。维持现状。
- 证据：`web/tests/audit/local-acceptance/known-items/alt-empty-images.md`

### 1.2 隐私页 CDN 措辞 — Blocked（需 CMS 写入）

- 事实：该段文字位于 Sanity `page` 文档（`translationKey=privacy`）的 `richText` 块（block `b11` / span `s10`），三语各一份；站点渲染取自 CMS，改动 fallback JSON 不会生效。
- 阻断原因：本轮约束“不写 CMS 数据”，且无 Sanity 写 token。
- 现文案与建议替换（保留“待法务审阅”标注不变）：

| 语言 | 现文案 | 建议替换（待法务确认） |
| --- | --- | --- |
| EN | This website uses locally stored assets and no third-party analytics, external fonts or tracking cookies. | Images on this website are delivered by Sanity's image CDN. The website uses no third-party analytics, external fonts or tracking cookies. |
| RU | Сайт использует локальные файлы оформления и не подключает стороннюю аналитику, внешние шрифты или отслеживающие файлы cookie. | Изображения на сайте доставляются через CDN изображений Sanity. Сайт не подключает стороннюю аналитику, внешние шрифты или отслеживающие файлы cookie. |
| AR | يستخدم الموقع ملفات محلية ولا يحمّل تحليلات خارجية أو خطوطاً خارجية أو ملفات تعريف ارتباط للتتبع. | تُقدَّم صور هذا الموقع عبر شبكة توصيل الصور (CDN) الخاصة بـ Sanity. ولا يستخدم الموقع تحليلات خارجية أو خطوطاً خارجية أو ملفات تعريف ارتباط للتتبع. |

- 需要用户：在 Sanity Studio 打开 `Privacy` 三个语言文档 → “External services” 段落替换为上面文本（或提供 Editor token 授权我们执行）；RU/AR 建议由译审确认后保存。

### 1.3 9 页 1–9px 视觉差异 — Accepted（渲染噪声，非代码缺陷）

本轮重跑（420 例）结果：

- 页头以下存在差异的用例：32/420（上一轮 37/420），**全部 1–9 像素**，全部落在已知 9 个页面（home / about / quality × EN/RU/AR）。
- 420/420 布局高度差为 0，无位移、无换行变化。
- 差异点抽样定位：`/about` 桌面 (504,705)、(362,726) 与 `/quality` (451,601) 均命中 CMS 图片 `<img>`（Sanity 派生图 `…-800x533.webp`）；参考站用本地同源图，尺寸/压缩不同，边缘 1px 重采样差异即产生个位数像素差。
- 用例数在两轮之间从 37 变为 32，属图片解码/抗锯齿的非确定性抖动，进一步说明不是结构或样式缺陷。
- 结论：不追像素，维持 Accepted；后续若接入真实客户图（D08），该差异会自然消失或需重建基线。

证据：`web/tests/audit/local-acceptance/known-items/pixel-diff-evidence.txt`、`pixel-diff-probes.txt`、`web/tests/visual/inner/results.json`

### 1.4 `test:enquiry` 限流断言 — Fixed

- 问题：脚本固定发 6 次就断言 429，而实现默认窗口允许 10 次 → 套件必然失败。
- 修复：`web/scripts/check-enquiry.mjs` 改为 `const rateLimitMax = Number(process.env.ENQUIRY_RATE_LIMIT_MAX ?? 10)`，循环 `rateLimitMax + 1` 次，断言第 11 次返回 429。
- 验证：`npm run test:enquiry` → `Enquiry checks passed: 200, 400, 403, 413, 415, 429, 502, 503 production-mock guard, OPTIONS.`
- 提交：`a0288ba`

### 1.5 `Link` hreflang 头协议 — Accepted（已在本地验证生产行为）

- 现状：中间件 `Link` 头由 next-intl 依据请求 URL 生成；本地直连 http 时输出 `http://`，但 HTML 内 canonical/hreflang 始终是 https。
- 验证：模拟 Vercel 转发头后输出正确：

```
curl -H 'x-forwarded-proto: https' -H 'Host: www.flaiafood.com' http://127.0.0.1:3100/
link: <https://www.flaiafood.com/>; rel="alternate"; hreflang="en", <https://www.flaiafood.com/ru>; ... hreflang="x-default"
```

- 结论：Vercel 生产会发送 `x-forwarded-proto: https`，头部即正确，无需关闭 `alternateLinks`，也不改代码。
- 残余：部署后需在 Preview/Production 用 `curl -I` 复核一次（列入上线检查）。
- 证据：`web/tests/audit/local-acceptance/known-items/link-header.txt`

### 1.6 基础安全响应头 — Fixed

改动（`web/next.config.ts`）：

- `poweredByHeader: false`（移除 `X-Powered-By`）；
- 全站 `/:path*` 增加：`X-Content-Type-Options: nosniff`、`Referrer-Policy: strict-origin-when-cross-origin`、`Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()`；
- 仅生产（`NODE_ENV=production`）追加 `Strict-Transport-Security: max-age=31536000`（不含 `includeSubDomains`/`preload`，避免影响其它子域，可后续按需扩展）；
- CSP 按约定本轮不做。

验证（生产构建）：`/`、`/ru`、`/ar`、`/contact`、`/studio`、`/sitemap.xml`、`POST /api/enquiry` 均返回上述头且无 `X-Powered-By`；dev（`NODE_ENV=development`）不含 HSTS，符合预期。

证据：`web/tests/audit/local-acceptance/known-items/security-headers.txt`

### 1.7 consent 文案缺空格 — Blocked（需批准，附两种修法）

- 事实：渲染结果 `I have read the<a>privacy notice</a>and agree…` 显示为 “theprivacy noticeand…”。
- 根因：Sanity 字段本身没有空格 —— `consentBefore: "I have read the"`、`consentLinkLabel: "privacy notice"`、`consentAfter: "and agree…"`；渲染器 `lib/sanity/render/templates.ts` 直接三段拼接。RU/AR 同样缺空格。
- 为何不自改：任何修法都会改变 1:1 参考站文本渲染（页头以下新增像素差），按本轮规则需先批准。
- 方案 A（推荐，改 CMS 数据，零代码）：把三语文档的 `consentBefore` 末尾、`consentAfter` 开头各加一个空格。仍需 CMS 写权限。
- 方案 B（改渲染器，无 CMS 写入）：仅当相邻字符串边界已有空格时才不加，否则补空格：

```diff
- return `<label class="consent full"><input type="checkbox" name="consent" required><span>${esc(
-   form.consentBefore ?? '',
- )}<a class="text-link" href="${esc(form.consentHref ?? '/privacy')}">${esc(
-   form.consentLinkLabel ?? '',
- )}</a>${esc(form.consentAfter ?? '')}</span></label>`;
+ const before = (form.consentBefore ?? '').trimEnd();
+ const after = (form.consentAfter ?? '').trimStart();
+ return `<label class="consent full"><input type="checkbox" name="consent" required><span>${esc(
+   before ? `${before} ` : '',
+ )}<a class="text-link" href="${esc(form.consentHref ?? '/privacy')}">${esc(
+   form.consentLinkLabel ?? '',
+ )}</a>${esc(after ? ` ${after}` : '')}</span></label>`;
```

- 影响面（方案 B）：6 个 contact 页（3 语），15 个视觉用例出现文本级像素差；需重建视觉基线。
- 需要用户：选择 A 或 B。选 A 请提供 CMS 写权限；选 B 请确认允许 src 渲染文本变化并接受更新基线。

### 1.8 D12/D13、真实邮件、全局限流 — Blocked

| 子项 | 阻断原因 | 需要的输入 |
| --- | --- | --- |
| D12 Sanity 项目归属与角色 | 需要客户 Organization 与成员权限，本地无法验证 | 客户 Sanity Organization ID；要加入的成员邮箱及角色（Administrator / Editor / Translator）；项目转移确认 |
| D13 Presentation + Draft Mode | 需要真实 Preview token 与项目配置 | Sanity 项目的 Viewer/Preview token（或 token 名称与权限）、Vercel Preview 域名、`SANITY_PREVIEW_SECRET` 存放方式确认 |
| 真实 Resend/SMTP（D14 上线前提） | 需要账号、域名验证与密钥；不得使用假 key | Resend 账号 + 验证 `flaiafood.com`（或子域）的 SPF/DKIM/DMARC 记录 + API key；或 SMTP host/port/user/pass；发件人与收件人确认 |
| 全局限流（多实例） | 需付费/托管 Redis 选型 | 选择 Upstash Redis / Vercel KV / 自建 Redis 之一；提供连接串与预算；随后把内存限流替换为共享存储并加 429 回归 |

以上四项本轮均未执行，也未用占位凭据。

## 2. 本轮回归（全部通过）

| 检查 | 命令 | 结果 |
| --- | --- | --- |
| 类型检查 | `npx tsc --noEmit` | exit 0 |
| 生产构建 | `npm run build` | exit 0（84 页 + 404 预渲染） |
| 路由 | `npm run test:routes` | `84 content URLs, 4 redirects, 7 localized 404 cases` |
| 视觉回归 | `npm run test:visual:inner` | 420 例完成；0 高度差；页头以下仅 32 例 ≤9px（已知 9 页） |
| 询盘 API | `npm run test:enquiry` | `200/400/403/413/415/429/502/503 + OPTIONS` 全通过 |
| 联系页 UI | `npm run test:contact` | `success/400/403/413/415/429/502/503 + production-mock guard` 全通过 |

说明：本轮未改动任何页面内容或样式，除方案 B 未实施外，页头以下视觉结论与上一轮一致；`web/tests/visual/inner/` 下的结果文件已随重跑更新（未提交，可按需保留或 `git checkout -- web/tests/visual/inner` 还原）。

## 3. 代码改动

提交 `a0288ba`：

- `web/next.config.ts`：`poweredByHeader: false` + 安全响应头（生产 HSTS）。
- `web/scripts/check-enquiry.mjs`：限流断言与默认配置对齐（11 次触发 429）。

## 4. 仍需用户决策/提供的清单

1. 隐私页三语文案：提供 CMS 写权限，或由编辑按 1.2 文本更新（法务/译审确认 RU/AR）。
2. consent 空格：选方案 A（改 CMS）或方案 B（改渲染器 + 更新视觉基线）。
3. D12：客户 Sanity Organization 与成员角色名单。
4. D13：Preview token、Vercel Preview 域名、Draft Mode secret 存放方式。
5. 邮件：Resend 账号与域名 DNS 验证（或 SMTP 凭据）、发件/收件人。
6. 限流：选择托管 Redis 方案并提供连接串与预算。
7. 上线后复核：`curl -I` 确认 `Link` 头为 https；确认 HSTS 已生效。
