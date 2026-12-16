# Flaia 官网 Sanity 接入方案（全新构建版）

**参考底稿**：`taobes/falaiya`，`main` 分支，commit `a5f92b5`（只作视觉、结构与文案参考，不是生产历史站点）  
**更新日期**：2026-12-16  
**构建前提**：全新构建。无历史 URL、无 301/旧链接兼容、无 GSC 历史迁移；参考站只提供页面结构、样式和内容底稿。  
**范围**：Sanity 接入设计 + 全新 Next.js 实现方案；本方案不修改业务代码，不包含截图实测。

---

## 0. 结论先行

### 0.1 已确认的 Phase 0 前提

1. **全新构建，不是历史站迁移。** 参考仓库里没有 `package.json`、`tsconfig.json`、`next.config.*`、Tailwind 配置或 React 代码；88 个手写 HTML 只作为页面结构、CSS 和文案底稿。新站从 Next.js 空项目开始，不继承旧 URL、不需要 301、不迁移 GSC 历史数据。
2. **单域 + 路径前缀。** 最终使用一个主域，英文在根路径，俄文 `/ru/`，阿文 `/ar/`；所有路由使用干净路径，不使用 `.html`。
3. **品牌与主体已定。** 公司名 `Hainan Flaia Industry Co., Ltd.`，品牌 `Flaia`；公开邮箱统一使用 `@flaiafood.com`，主邮箱 `sales@flaiafood.com`；电话、地址沿用参考站；`bucent@toabes.com` 不公开。本文示例主域使用 `https://www.flaiafood.com`，最终以部署配置为准。
4. **参考站内容即定稿底稿。** 只替换品牌与做事实纠错，不重写、不扩写；产品字段照搬，免责声明保留；六类应用图先用现有通用图，后续在 CMS 替换；社交链接先保留不可点击占位。
5. **表单改为 Serverless + 邮件。** 使用 Next.js Route Handler + Resend/SMTP，不再采用参考站的 mailto 草稿；隐私政策需同步改为“表单提交到服务器并由邮件服务发送”。
6. **三语种仍是三套完整文档。** 29 个参考页面 × 3 语种，每语种 73 张表格、标题层级一致；新站去掉独立的 `enquiry` 页面，可路由内容为 28 页 × 3 语种 = 84 个页面文档。现有俄文/阿文译稿直接发布，上线后再修订。

### 0.2 方案主张

| 决策 | 建议 | 理由 |
|---|---|---|
| 工程量 | 按参考站 1:1 重建 Next.js 前端，再接 CMS；不做历史站迁移 | 参考代码是静态底稿，生产是全新构建；无旧 URL/301/GSC 负担 |
| 页面建模 | 固定模板 + 类型化字段，不做自由 page builder | 12 套模板 / 28 个内容页结构稳定，自由拖拽会破坏视觉一致性 |
| 三语种 | 路由内容用文档级；站点设置用字段级；产品事实放语言中立共享文档 | 见第 3 节 |
| URL | 单域，英文根路径，俄文 `/ru/`，阿文 `/ar/`，全部干净路径 | Phase 0 已确认；无历史链接兼容需求 |
| 样式 | 继续使用参考站 `site.css`，不重写为 Tailwind | 保护像素一致性 |
| 表单 | Serverless API + Resend/SMTP | Phase 0 已确认；联系页、隐私页和 API 同步设计 |
| 内容治理 | 参考站文案为底稿，只做品牌与事实纠错；免责声明保留；法务审阅在上线后 | 客户已确认内容即定稿，避免二次创作和范围膨胀 |
| 品牌 | `Flaia` / `Hainan Flaia Industry Co., Ltd.` / `sales@flaiafood.com` | 全站统一品牌与联系信息，`bucent@toabes.com` 不公开 |

### 0.3 本次分析的限制

- 参考仓库完整（审查时 `git status` 干净，160 个受版本控制文件），未发现缺分支或缺文件。
- 当前 Linux 环境没有 `pwsh`/`powershell`，**无法运行** `tools/build.ps1 -Verify` 和 `tools/build-css.ps1`，因此“磁盘 HTML 与生成脚本完全一致”只能静态核对，未做运行验证。
- 仓库没有 `package.json`、测试、CI、锁文件，也没有可启动的开发服务器；本次未启动站点、未截图、未跑 Lighthouse。
- 俄文/阿文只做了结构与数量核对，没有做语言质量审校；Phase 0 已决定直接发布现有译稿，上线后再改。
- 未接入 Sanity/Vercel/Resend 账号，projectId、dataset、发件域名、token 均需后续创建。
- 主域字符串以最终 DNS 为准；本文用 `https://www.flaiafood.com` 作为示例，替换时只需改 `SITE_URL`。

---

## 1. 技术栈与目录结构

### 1.1 参考站现状（实测）

| 维度 | 参考站现状 | 证据 |
|---|---|---|
| 框架 | 无框架，纯静态 HTML5；新站不复用其构建方式 | 无 `package.json`；`website/*.html`、`website/ru/*.html`、`website/ar/*.html` |
| 路由 | 文件路径路由：英文在根目录，俄文 `/ru/`，阿文 `/ar/`，三语种同名文件 | `tools/build.ps1` 的 `Get-TargetPrefix`（第 74–80 行）；`website/` 目录结构 |
| 样式 | 手写 CSS，11 个层文件由脚本合并/压缩成 `website/assets/site.css`（1,509 行）和 `site-applications.css`；字体为 `Arial, 'Segoe UI', sans-serif`；无 Tailwind | `tools/css-src/` 共 11 个文件；`website/assets/site.css` 头部注释与 `:root` |
| 构建 | Windows PowerShell 5：`build.ps1` 重建外壳，`build-css.ps1` 重建 CSS，支持 `-Verify`；仅用于参考站基线，不进入新站生产 | `tools/build.ps1`、`tools/build-css.ps1` |
| 关键依赖 | 无 npm 依赖；5 个原生 JS 文件共 342 行；43 个静态资源（34 个 `.webp`、1 个 `.jpg`、1 个 `.png`、5 个 `.js`、2 个 `.css`） | `website/assets/`；`wc -l assets/*.js` |
| 正文内容 | 每个页面 `<main>` 手写，作为新站内容底稿 | 例如 `website/index.html` 第 56–315 行、`website/product-gms.html` 第 55–502 行 |
| 外壳内容 | `site.config.json` 提供品牌、联系方式、导航、页脚、结尾 CTA 的三语种文案，作为新站设置底稿 | `tools/site.config.json` 第 18–148 行；`build.ps1` 第 124–177 行 |
| SEO 元数据 | `pages.json` 每页 title/description；`build.ps1` 生成 canonical、hreflang、OG、Twitter、JSON-LD、sitemap、robots；新站只沿用字段值，不继承 URL | `tools/pages.json`（87 条）；`build.ps1` 第 179–318 行、第 506–527 行 |
| 三语种机制 | 三套独立 HTML；`html lang` 与 `dir="rtl"`（仅阿文）；hreflang 3 种 + `x-default`；`ogLocale`；语言切换按同文件名跳转 | `build.ps1` 第 101–122 行、第 179–248 行、第 402–443 行；`site.config.json` 第 20–148 行 |
| UI 微文案 | 询盘表单状态、产品/文章计数、轮播 aria、社交标题等另存在 `site.js` 的 `COPY` 对象和三处 HTML 内联 | `website/assets/site.js` 第 6–55 行；`banner-carousel.js`、`social-links.js` |
| 表单 | `contact.html` 的 `<form action="contact.html" method="post">` 被 JS 拦截，只生成 mailto 草稿和下载文本；**新站改为 Serverless + Resend/SMTP** | `website/contact.html` 第 75 行起；`site.js` 第 119–180 行；`privacy.html` |
| 部署 | 纯静态，仓库内无 Vercel/Netlify 配置；`sitemap.xml` 84 条 URL，`robots.txt` 由 `indexable` 开关生成 | `website/sitemap.xml`、`website/robots.txt` |
| 测试/CI | 无 | 无测试目录、无 CI 配置、无锁文件 |

**参考站规模（用于内容清点）**：

| 指标 | 数量 |
|---|---:|
| 参考 HTML 页面 | 88（EN 30，RU 29，AR 29） |
| `pages.json` 页面记录 | 87（29 × 3） |
| 参考站每语种表格 | 73（11 个产品 × 6 + 6 个应用详情 × 1 + 质量页 × 1） |
| 产品家族 | 11 |
| 应用详情页 | 6（每语种） |
| 博客文章 | 3（每语种） |
| 新站可路由页面 | 85（84 个内容页 + 1 个 404；不建 `enquiry`） |
| 新站页面文档 | 84（28 × 3） |

### 1.2 目标技术栈（建议锁定版本）

版本于 2026-12-16 通过 npm registry 查询；落地时写入 lockfile，不使用 `latest`。

| 包 | 建议版本 | 用途/备注 |
|---|---:|---|
| Node.js | 22.23.4 | 本机当前版本；Vercel 选择 22.x |
| `next` | 16.5.1 | App Router、ISR、Route Handlers |
| `react` / `react-dom` | 19.3.1 | Sanity 7 的 peer 要求 `^19.3.1` |
| `typescript` | 7.0.2 | 若 Sanity/编辑器工具链出现兼容问题，回退到 5.9.x 并锁 minor |
| `tailwindcss` | 4.3.5 | **仅用于新增组件/后台辅助 UI**；参考页面不改写 |
| `sanity` | 7.0.0 | Studio |
| `next-sanity` | 13.5.2 | `sanityFetch`、`NextStudio`、`parseBody` |
| `@sanity/client` | 8.18.0 | 数据客户端 |
| `@sanity/image-url` | 2.2.0 | 图片 URL |
| `@sanity/document-internationalization` | 7.0.3 | 文档级翻译元数据 |
| `@sanity/vision` | 7.0.0 | GROQ 调试（仅开发环境） |
| `@sanity/locale-zh-hans` | 2.1.42 | Studio 中文界面，降低客户使用门槛 |
| `@portabletext/react` | 8.0.2 | 博客/隐私页富文本渲染 |
| `next-intl` | 4.17.3 | 三语种路由与 UI messages |
| `resend` | 6.45.0 | 询盘邮件发送 |
| `zod` | 4.6.7 | 表单/API 服务端校验 |
| `@upstash/ratelimit` | 2.2.4 | 可选：API 限流；若不用则用 Vercel WAF/简单蜜罐 |
| `@playwright/test` | 1.66.0 | 视觉回归 |
| `pixelmatch` | 8.0.0 | 像素差异对比（Playwright 内置也可） |

**Tailwind 的边界**：`preflight` 会重置 `body`、标题、列表、图片等基础样式，直接引入会破坏参考站 1,509 行 CSS 的视觉结果。建议：
- 根布局只引入参考站 `site.css` / `site-applications.css`；
- Tailwind 只按需引入 `theme` + `utilities`，不加载 preflight；
- 参考页面不使用任何 Tailwind 类；新增组件优先 CSS Modules，避免与参考层叠冲突。

### 1.3 目标目录结构

```text
app/
  (site)/
    [locale]/
      layout.tsx                     # 站点根布局：html lang/dir、Header、Footer、Closing、messages
      page.tsx                       # 首页
      about/page.tsx
      products/page.tsx
      products/[slug]/page.tsx
      applications/page.tsx
      applications/[slug]/page.tsx
      quality/page.tsx
      blog/page.tsx
      blog/[slug]/page.tsx
      contact/page.tsx
      privacy/page.tsx
      not-found.tsx
  (studio)/
    layout.tsx                       # Studio 独立根布局（html/body），不套站点 Header/Footer
    studio/[[...tool]]/page.tsx      # 嵌入 Studio，URL 为 /studio
  api/
    draft-mode/enable/route.ts
    revalidate/route.ts
    enquiry/route.ts                 # 询盘 Serverless API（Resend/SMTP）
  sitemap.ts
  robots.ts

components/
  layout/{UtilityBar,Header,Nav,LanguageSwitch,Footer,ClosingBand,TopButton,SocialLinks}.tsx
  home/{BannerCarousel,BuyerStrip,CompanySection,ProductSection,TechnicalSection,ApplicationsSection,DocumentsSection,FaqSection,BlogTeaserSection}.tsx
  products/{ProductDirectory,ProductCard,ProductFacts,DataTable,ProductFilters}.tsx
  applications/{ApplicationCard,ApplicationPoints,ApplicationImage}.tsx
  blog/{ArticleList,BlogFilter,ArticleBody,ArticleSidebar}.tsx
  forms/EnquiryForm.tsx
  seo/{JsonLd,Breadcrumbs}.tsx

lib/
  sanity/{client.ts,fetch.ts,image.ts,queries/*.ts}
  i18n/{routing.ts,navigation.ts,messages.ts,paths.ts}
  email/{send-enquiry.ts,render.ts,rate-limit.ts}
  seo.ts
  format.ts                          # Intl 日期、复数

sanity/
  env.ts
  schemaTypes/
    documents/{siteSettings,homePage,aboutPage,productsPage,productFamily,productPage,
               applicationsPage,applicationPage,qualityPage,blogIndexPage,blogCategory,
               blogPost,contactPage,privacyPage}.ts
    objects/{seo,localizedString,localizedText,imageWithAlt,dataRow,faqItem,cta}.ts
    index.ts
  structure.ts
  presentation.ts

messages/{en,ru,ar}.json             # 表单、计数、轮播/导航 aria 等 UI 文案
public/assets/                        # 参考站 43 个静态资源先原样迁入
styles/site.css                       # 从 website/assets/site.css 原样复制
styles/site-applications.css
scripts/
  import/{extract-html.ts,seed.ts,verify-counts.ts}
  visual/{manifest.ts,capture.ts,diff.ts}
tests/{visual,e2e,api}/
sanity.config.ts
sanity.cli.ts
next.config.ts
```

> 路由组/根布局的最终形态按 next-intl 官方 App Router 模板落地；硬约束只有两个：`/studio` 不进入 locale 中间件、不套站点 Header/Footer；站点 `layout.tsx` 负责输出 `<html lang/dir>`。

### 1.4 三语种实现机制（参考站对照 → 新站）

**参考站机制（只作对照）**：

- 英文页面直接位于 `website/` 根目录，俄文/阿文分别在 `website/ru/`、`website/ar/`。
- 语言切换由 `build.ps1` 的 `Get-LangOptions` + `Get-TargetPrefix` 生成，目标是“同文件名、不同语言目录”（`build.ps1` 第 74–80、101–122 行）。
- `html` 元素按 `site.config.json` 的 `lang`、`dir` 输出；只有阿文 `dir="rtl"`（`build.ps1` 第 402–443 行）。
- `Get-SeoHead` 为每页生成 3 个 `hreflang` + `x-default`（英文），canonical 指向本站对应路径（`build.ps1` 第 179–248 行）。
- 语言切换只切成同栏目/同产品，不翻译 slug。
- 阿文不是整页镜像：`review/语言审阅说明.md` 明确“导航、图文、侧栏和页脚的左右位置与英文一致，仅阿文文字块保留从右向左阅读”。新站不能引入会自动翻转布局的逻辑属性。

**新站机制**：

| 项目 | 设计 |
|---|---|
| 路由 | `next-intl` + `app/(site)/[locale]/...`；`localePrefix: 'as-needed'`，英文在根，俄文 `/ru`，阿文 `/ar` |
| 自动语言跳转 | `localeDetection: false`，不根据 `Accept-Language` 自动跳转 |
| 静态参数 | 每个路由 `generateStaticParams()` 返回 `en`、`ru`、`ar` |
| `html` 属性 | `lang={locale}`；`dir={locale === 'ar' ? 'rtl' : undefined}` |
| 语言切换 | `usePathname()` 替换 locale 前缀；目标语言没有对应文档时隐藏该语言链接，不做跨语言正文回退 |
| slug | 三语种共用同一 ASCII slug（`gms`、`bakery`、`choosing-food-emulsifiers`），保持 hreflang 与语言切换简单 |
| UI 文案 | `messages/{en,ru,ar}.json`（表单标签、状态、计数、轮播/侧栏 aria、复数规则） |
| 页面文案 | 每个语种一份 CMS 文档（文档级 i18n） |
| RTL | 只设置 `dir="rtl"`；保留参考站 `locale-rtl.css` 的覆盖方式，不做布局镜像 |
| hreflang | `generateMetadata.alternates.languages` 输出 `en`/`ru`/`ar`/`x-default`，规则与参考站 `Get-SeoHead` 一致 |

**新站 URL 结构（全部干净路径，不使用 `.html`）**：

| 路由 | 内容 | 语种 |
|---|---|---|
| `/` | 首页 | en / ru / ar |
| `/about` | 关于我们 | en / ru / ar |
| `/products` | 产品列表 | en / ru / ar |
| `/products/[slug]` | 11 个产品详情（`gms`、`datem`…） | en / ru / ar |
| `/applications` | 应用总览 | en / ru / ar |
| `/applications/[slug]` | 6 个应用详情（`bakery`…） | en / ru / ar |
| `/quality` | 质量与供应 | en / ru / ar |
| `/blog` | 博客列表 | en / ru / ar |
| `/blog/[slug]` | 3 篇文章 | en / ru / ar |
| `/contact` | 联系我们 | en / ru / ar |
| `/privacy` | 隐私政策 | en / ru / ar |
| `/ru/...`、`/ar/...` | 上述路由的语言前缀版本 | ru / ar |
| 未匹配路由 | `not-found.tsx` 输出 404，不单独建 `/404` 页面 | 全部 |

**全新构建的 URL 约束**：

- 不生成 `.html` 路径，不需要 301/旧链接兼容，不迁移 GSC 历史数据。
- 不建 `/enquiry` 路由；参考站的 `enquiry.html` 内容不进入新站，导航和表单不再指向它；直接访问 `/enquiry` 由 `not-found.tsx` 返回 404。
- 英文不使用 `/en` 前缀；`/en/...` 不建路由。
- `trailingSlash: false`；canonical 与 hreflang 只指向新 URL。
- 只保留一个主域作为 canonical；apex 到 `www` 的 host 级跳转可在部署层处理，不属于历史 URL 兼容。

### 1.5 构建与运行脚本（目标）

| 脚本 | 作用 |
|---|---|
| `pnpm dev` / `pnpm build` / `pnpm start` | 本地与 Vercel 构建 |
| `pnpm sanity:dev` | 可选：独立启动 Studio |
| `pnpm sanity:typegen` | 从 schema + GROQ 生成 TypeScript 类型 |
| `pnpm content:extract` | 从静态 HTML 抽取 JSON（只读，不写 website） |
| `pnpm content:seed` | 幂等导入 Sanity（`createOrReplace`，固定 `_id`） |
| `pnpm content:verify` | 校验文档数、表格数、图片、必填字段 |
| `pnpm visual:baseline` | 对参考站截图，建立视觉基线 |
| `pnpm visual:diff` | 参考站与新站截图对比，输出 HTML 报告 |
| `pnpm test:e2e` | Playwright 交互与表单测试 |
| `pnpm test:api` | 询盘 API 校验/邮件发送测试 |

`tools/*.ps1` 只用于在 Windows 上重建参考站外壳和 CSS，作为视觉基线与内容抽取来源；不进入新站生产构建。CI（GitHub Actions/Vercel）不能依赖 PowerShell。

---

## 2. 页面与内容清单

### 2.1 全局外壳（每页复用）

| 区块 | 参考站来源 | 是否进 CMS | 说明 |
|---|---|---|---|
| Utility bar（行业说明 + 邮箱） | `site.config.json` 的 `locales.*.utility`、`emailLabel`；`build.ps1` 第 420 行附近 | 是 | `siteSettings.localeCopy` |
| Header（Logo、菜单按钮、主导航、报价按钮、语言切换） | `build.ps1` 第 402–443 行；`site.config.json` 的 `nav`、`quote`、`languageLabels` | 部分是 | 文案/链接目标进 CMS；导航顺序、图标、路由结构由代码维护 |
| Closing band | `site.config.json` 的 `closing`；`build.ps1` 第 159–177 行 | 是 | 标题、正文、按钮文案 |
| Footer（关于、产品链接、快速链接、联系方式、社交、版权、隐私） | `site.config.json` 的 `footer`、`addressHtml`、`phones`、`copyright`；`build.ps1` 第 124–157 行 | 是 | 页脚产品链接的“6 个固定产品”由代码维护；文案进 CMS |
| 社交链接 | `assets/social-config.js`（5 个平台，URL 全为空） | 是 | `siteSettings.socialLinks`；空 URL 仍渲染为不可点击占位 |
| Back to top / 菜单图标 | `site.config.json` 的 `top`、`menuIcon`、`topIcon` | 部分是 | 文案进 CMS；图标字符由代码维护 |
| SEO/JSON-LD/sitemap/robots | `pages.json` + `build.ps1` 模板 | 部分是 | 字段进 CMS；模板与 Breadcrumb/JSON-LD 结构由代码维护 |

### 2.2 逐页清单（参考站清点；除 404 外每页另有 RU/AR 两份；新站不建 enquiry）

> 词数为 `<main>` 内可见文本统计，含产品页侧栏重复；表格数含产品页 6 张表。  
> “CMS”列：全部 = 正文/图片/表格全部由 CMS 驱动；部分 = 列表/选项由 CMS 派生，或仍有代码维护的交互文案；否 = 建议留在代码。

| # | 页面 | 文件 | 词数 | 表格 | 主要写死内容 | CMS |
|---:|---|---|---:|---:|---|---|
| 1 | 首页 | `index.html` | 635 | 0 | 5 张轮播图与文案、4 类买家条、公司介绍、4 个重点产品 + 11 产品索引、技术支持、6 个应用入口、文档说明、3 条 FAQ、3 篇博客 teaser | 全部（产品/应用/博客卡片由引用或最新文章查询生成） |
| 2 | 关于我们 | `about.html` | 271 | 0 | 3 段公司介绍、3 张实验室图、R&D 声明、3 步合作流程 | 全部 |
| 3 | 产品列表 | `products.html` | 675 | 0 | 11 张产品卡（名称、E 号、全名、形态、应用、焦点、图片说明）、搜索/应用筛选、结果计数 | 部分（列表由产品文档生成；筛选标签/计数在 `messages`） |
| 4 | 产品 GMS | `product-gms.html` | 903 | 6 | 侧栏产品目录、主图、3 条选型事实、E471、6 张表、3 条特性、应用评估、TDS/COA/SDS、图片、2 条 FAQ、4 个相关产品 | 全部 |
| 5 | 产品 DATEM | `product-datem.html` | 868 | 6 | 同上模板 | 全部 |
| 6 | 产品 PGE | `product-pge.html` | 861 | 6 | 同上模板 | 全部 |
| 7 | 产品 Sugar Esters | `product-sugar-esters.html` | 855 | 6 | 同上模板；当前为明确标注的 AI 示意图 | 全部 |
| 8 | 产品 SSL | `product-ssl.html` | 852 | 6 | 同上模板 | 全部 |
| 9 | 产品 PGMS | `product-pgms.html` | 845 | 6 | 同上模板 | 全部 |
| 10 | 产品 PGPR | `product-pgpr.html` | 837 | 6 | 同上模板 | 全部 |
| 11 | 产品 CITREM | `product-citrem.html` | 830 | 6 | 同上模板 | 全部 |
| 12 | 产品 Soya Lecithin | `product-lecithin.html` | 824 | 6 | 同上模板 | 全部 |
| 13 | 产品 CSL | `product-csl.html` | 819 | 6 | 同上模板 | 全部 |
| 14 | 产品 GML | `product-gml.html` | 801 | 6 | 同上模板 | 全部 |
| 15 | 应用总览 | `applications.html` | 173 | 0 | 6 张应用卡（标题、简述、图片位、占位说明） | 全部（卡片由应用文档生成） |
| 16 | 应用 Noodles | `application-noodles.html` | 405 | 1 | 标题/导语、图片位、3 个选型要点、5 个讨论产品、询盘清单、5 个产品卡、3 步评估 | 全部（产品卡由 `applicationKeys` 生成） |
| 17 | 应用 Bakery | `application-bakery.html` | 399 | 1 | 同上模板，5 个产品 | 全部 |
| 18 | 应用 Dairy | `application-dairy.html` | 383 | 1 | 同上模板，4 个产品 | 全部 |
| 19 | 应用 Beverages | `application-beverages.html` | 365 | 1 | 同上模板，4 个产品 | 全部 |
| 20 | 应用 Fats | `application-fats.html` | 364 | 1 | 同上模板，4 个产品 | 全部 |
| 21 | 应用 Chocolate | `application-chocolate.html` | 337 | 1 | 同上模板，3 个产品 | 全部 |
| 22 | 质量与供应 | `quality.html` | 452 | 1 | 技术支持、文档 3 卡、Halal 3 卡、2 张实验室图、5 行订单信息表、合规说明 | 全部 |
| 23 | 博客列表 | `blog.html` | 164 | 0 | 分类筛选（3/1/1/1/0）、3 篇文章卡、空状态、侧栏询盘卡 | 部分（分类/计数/文章由 CMS 生成） |
| 24 | 博客文章 1 | `blog-choosing-food-emulsifiers.html` | 347 | 0 | 分类/日期、导语、4 节目录与正文、相关产品/应用/更多文章 | 全部 |
| 25 | 博客文章 2 | `blog-bakery-emulsifier-evaluation.html` | 345 | 0 | 同上模板 | 全部 |
| 26 | 博客文章 3 | `blog-preparing-an-emulsifier-quotation.html` | 339 | 0 | 同上模板 | 全部 |
| 27 | 联系我们 | `contact.html` | 361 | 0 | 联系信息、地址、社交、9 个表单字段 + 同意勾选、邮件草稿成功面板、noscript | 部分（联系信息/选项进 CMS；字段名/校验/提交逻辑在代码） |
| 28 | 询盘（参考站孤儿页） | `enquiry.html` | 31 | 0 | 一段导语 + 返回/邮件链接 | 不建路由；内容并入联系页，直接访问 `/enquiry` 返回 404 |
| 29 | 隐私政策 | `privacy.html` | 143 | 0 | 4 节说明（表单本地草稿、信息范围、外部服务、联系） | 全部（按 Serverless 表单改写事实描述；法务审阅在上线后） |
| 30 | 404 | `404.html` | 52 | 0 | 标题、说明、3 个按钮、提示 | 否（内容在 `build.ps1` 的 `$extraPages`，建议代码维护） |

### 2.3 内容来源分类与去留

| 内容 | 当前位置 | 建议 | 理由 |
|---|---|---|---|
| 页面正文、标题、导语、卡片文案 | 各 `website/**/*.html` 的 `<main>` | 进 CMS | 客户日常要改的就是这些 |
| 产品规格表、应用评估表、文档表、FAQ | 产品页/应用页/质量页 HTML | 进 CMS（类型化行） | 结构化表格，不能交给自由富文本 |
| 图片、alt、caption、图片说明 | `website/assets/*` + HTML | 进 CMS（Sanity image） | 六类应用图、产品图、OG 图需客户替换 |
| 导航/页脚/结尾 CTA/工具条文案 | `site.config.json` | 进 CMS（字段级） | 三语种同时维护，且与布局绑定 |
| SEO title/description、文章日期、ogType | `pages.json` | 进 CMS | 每页独立 metadata |
| 联系信息、电话、地址、社交 URL | `site.config.json`、`social-config.js` | 进 CMS | Phase 0 已统一为 `sales@flaiafood.com`；`bucent@toabes.com` 不公开；单一来源 |
| 产品事实（code、E 号、形态、应用标签、排序、图片） | 产品页、产品列表 `data-*`、应用页产品卡 | 进 CMS（语言中立的 `productFamily`） | 避免 33 份产品页各写一遍 E 号 |
| 表单字段名、类型、必填、服务端校验、提交 API | `contact.html` + `site.js` | **代码** | 与可访问性和行为绑定；新站改用 Serverless API |
| 产品搜索/应用筛选、博客分类筛选、轮播、移动菜单、回顶 | `site.js`、`banner-carousel.js` 等 | **代码** | 交互逻辑；数据来自 CMS 属性 |
| UI 微文案（“3 articles”、表单状态、aria、复数） | `site.js` 的 `COPY`、HTML 内联 | **代码**（`messages/*.json`） | 与复数规则、表单行为绑定，放 CMS 容易与逻辑脱节 |
| JSON-LD、BreadcrumbList、sitemap、robots | `build.ps1` 模板 | **代码** | 结构化数据模板不应由客户编辑 |
| 合规/免责声明（“目录参考”“以报价为准”“不构成批准”） | 产品页 `scope-note`、质量页等 | 进 CMS（受控字段） | Phase 0 已定保留现有声明、法务审阅在上线后；放 CMS 便于修订，但字段必填并加说明，避免客户误删 |
| 404 文案 | `build.ps1` `$extraPages` | **代码** | 单页、低频、无 SEO 价值 |
| `review/*.md`、`客户审核清单.html`、`开始查看.html` | 仓库根/子目录 | **不部署** | 内部审核资料，不属于新站内容 |
| `enquiry.html` | 参考站独立孤儿页 | **不建模、不建路由** | 内容仅 31 词，已被联系页覆盖；`/enquiry` 直接 404 |

### 2.4 重复与耦合点（为什么需要单一内容源）

- **三语种全量复制**：每个页面 3 份 HTML，正文合计约 4.4 万词；任何文案修改要改 3 个文件。
- **产品侧栏重复**：每个产品页同时渲染移动端 `<details>` 和桌面 `<aside>` 两套产品目录（同一内容两份 DOM），33 个产品页共 66 份目录块；产品分组、计数、aria 全部写死。
- **产品事实多处出现**：E 号、全名、形态、应用标签同时出现在 11 个产品页、产品列表的 `data-search`/`data-apps`、应用页产品卡、首页产品索引；当前靠手工保持一致。
- **表格量**：每语种 73 张表，共 219 张；产品页 6 张表的行结构固定（含表头为 2/6/4/5/5/4 行），适合类型化 schema。
- **两套 i18n**：外壳文案在 `site.config.json`，正文在三套 HTML，UI 微文案在 `site.js` 的 `COPY`；三者没有统一翻译键。
- **图片位重复**：6 个应用图位在总览页和 6 个详情页重复出现；`data-image-slot` 目前指向已有通用图，不是真正空占位（`site.js` 第 183–195 行会加载并替换）。

---

## 3. 三语种内容组织评估

### 3.1 参考站结构的证据

| 证据 | 数值/事实 | 含义 |
|---|---|---|
| 页面数量 | EN 29 + RU 29 + AR 29 = 87；另有 EN 404 | 三语种完全对等，404 例外 |
| 标题层级 | 每页三语种 `h1/h2/h3` 数量一致（产品页 20–22 个） | 三语种是同一模板的完整翻译，不是摘要 |
| 表格 | 每语种 73 张，行结构一致 | 产品/应用/质量内容全量翻译 |
| 词数 | EN 15,536 / RU 14,531 / AR 13,686 | 译文完整，RU/AR 不是占位 |
| 路由 | 同文件名跨语言目录 | 参考站实践接近“每语种独立文档” |
| 外壳 | `site.config.json` 一个文件内含 3 个 locale 对象 | 小规模、布局绑定的文案适合字段级 |
| UI 微文案 | `site.js` 一个 `COPY` 对象按 `lang` 分支 | 与表单/计数/复数逻辑绑定，适合代码维护 |

结论：**参考站在正文层面事实上就是文档级 i18n，只是“文档”是 HTML 文件；外壳是字段级。新站沿用这个划分。**

### 3.2 字段级 vs 文档级

| 维度 | 字段级（一个文档含 `{en,ru,ar}`） | 文档级（每语种独立文档） |
|---|---|---|
| 编辑体验 | 一个表单很长；产品页约 80+ 字段 × 3，客户容易迷失 | 每语种一个干净表单，和参考站 28 页/语种一一对应 |
| 发布粒度 | 三种语言同时发布 | 可按语种独立发布/回滚 |
| 翻译工作流 | 译者在同一文档上改，易冲突；无独立草稿 | 每个语种独立编辑，后续修订互不干扰 |
| 缺失翻译 | 字段可空，页面可能出现空块 | 缺文档就不发布该语种；可显式隐藏语言入口 |
| 引用 | 产品/应用引用简单，直接指向一个文档 | 引用必须区分语种；需用语言中立 key 解析 |
| 导入成本 | 需要把 3 份 HTML 合并成 1 份，逐字段对齐 | 3 份 HTML → 3 份文档，接近 1:1 |
| 校验 | 每个语言字段分别校验，规则重复 | 文档级必填/长度校验更自然 |
| 文档数量 | 约 28 个页面文档 + 11 产品 | 84 个页面文档 + 11 产品家族 |
| 未来扩展 | 新语种要改所有文档结构 | 新语种只需新增一套文档 |
| 主要风险 | 表单过长、发布耦合、翻译冲突 | 文档多、引用易错、共享事实重复 |

### 3.3 建议：文档级为主，字段级只用于“设置/共享事实”

**推荐组合**：

1. **可路由内容全部文档级**：`homePage`、`aboutPage`、`productsPage`、`productPage`、`applicationsPage`、`applicationPage`、`qualityPage`、`blogIndexPage`、`blogPost`、`contactPage`、`privacyPage`。每语种一份，带 `language` 字段，用 `@sanity/document-internationalization` 的 `translation.metadata` 关联。**不建 `enquiryPage`**。
2. **站点设置字段级**：`siteSettings` 单例，`localeCopy` 内按 `en/ru/ar` 存导航、页脚、结尾 CTA、工具条、语言标签等。它对应参考站 `site.config.json` 的形态，字段少、总是三语一起改。
3. **产品共享事实语言中立**：`productFamily` 11 个文档保存 `code`、`eNumber`、`group`、`order`、`image`、`applicationKeys`、`relatedCodes`；三语种 `productPage` 通过 `family` 引用它。这样 E 号、应用标签、排序、图片只存一份。
4. **博客分类字段级**：`blogCategory` 4 个文档（Product Knowledge、Application Guides、Buying Guides、Company News），`title` 用 `{en,ru,ar}`；“All Articles”是筛选按钮，不建模。
5. **引用规则**：页面里的产品关联只引用 `productFamily`；应用关联用 `applicationKey` 字符串（`bakery`、`dairy`…），渲染时按当前 locale 查询对应 `applicationPage`。**不要**在英文首页里直接引用俄文/阿文文档，也不要让编辑器手动选“对应语种文档”。

**理由（针对本项目）**：

- 去掉 `enquiry` 后，新站 84 个页面文档正好是 28 × 3，文档级可以 **1:1 对齐**参考站内容，不需要先把三份 HTML 合并；这是保证视觉一致的最低风险路径。
- Phase 0 已定现有 RU/AR 译稿直接发布、上线后再改；文档级仍然更适合后续按语种修订和回滚，不会因为改俄文而牵动英文。
- 博客目前只有 3 篇，但 `blog.html` 已预留 “Company News 0”；未来很可能英文先发、译文后补。文档级可以自然表达“某语种暂无此文”，字段级则要处理大量空字段。
- 产品页字段多、表格多（每页 6 张表），字段级会形成超长表单；客户没有技术背景，文档级更接近“一页一表单”的直觉。
- 与 `siteSettings` 的字段级外壳保持一致，避免为了“统一”而把导航/页脚也拆成 3 份文档。

### 3.4 文档 ID、翻译关联与 slug 规范

| 文档 | `_id` 规则 | 示例 | 语言 |
|---|---|---|---|
| 站点设置 | `siteSettings` | `siteSettings` | 字段级 |
| 页面 | `<type>.<locale>` | `homePage.en`、`aboutPage.ru`、`qualityPage.ar` | 文档级 |
| 产品家族 | `productFamily.<code>` | `productFamily.gms` | 中立 |
| 产品页面 | `productPage.<code>.<locale>` | `productPage.gms.ru` | 文档级 |
| 应用页面 | `applicationPage.<key>.<locale>` | `applicationPage.bakery.ar` | 文档级 |
| 博客文章 | `blogPost.<slug>.<locale>` | `blogPost.choosing-food-emulsifiers.en` | 文档级 |
| 博客分类 | `blogCategory.<key>` | `blogCategory.knowledge` | 字段级 |
| 404 | `notFoundPage.en`（可选） | — | 单语 |

- `language` 字段：`en` / `ru` / `ar`，由国际化插件写入；业务表单中隐藏/只读。
- `translation.metadata`：由 `@sanity/document-internationalization` 自动创建，把同一内容的 3 个文档关联起来；不要在业务文档里手写翻译引用数组。
- `slug`：三语共用，例如 `gms`、`bakery`、`choosing-food-emulsifiers`；产品页 slug 从 `family.code` 派生，应用页从 `key` 派生。
- 页面 key：`home`、`about`、`products`、`applications`、`quality`、`blog`、`contact`、`privacy`，用于代码中的固定路由与查询；不设 `enquiry`。

### 3.5 缺失翻译、回退与 RTL 规则

- **不做自动正文回退**：如果 `ru` 文档不存在，`/ru/...` 返回 404 或该语言入口隐藏；不要用英文正文填充俄文页面（会破坏 lang 语义）。
- **语言切换**：目标语种没有文档时隐藏该语言链接；当前三语种完整，因此初期不会触发。
- **RTL**：只设置 `dir="rtl"`；不引入 `margin-inline` 等会自动翻转的布局改动；保留 `locale-rtl.css` 的现有覆盖。`review/语言审阅说明.md` 明确阿文不整页镜像。
- **发布策略**：Phase 0 已定 RU/AR 现有译稿直接发布、上线后再改；不设发布前审校卡点。可保留 `lastReviewedAt`/`reviewNote` 等辅助字段，但不阻断发布。
- **翻译元数据**：Studio 中按语言筛选文档；`translation.metadata` 隐藏，不暴露给客户，避免误删关联。

---

## 4. Sanity 接入设计

### 4.1 项目与运行配置

| 项 | 建议 |
|---|---|
| Sanity 项目 | **客户 Organization 持有**，项目名 `flaia`，生产 dataset `production`；团队作为 Administrator，客户作为 Editor/Translator |
| API 版本 | 固定 `2026-12-16`（写死在 `client` 与 `webhook` 配置中） |
| CDN | 服务端发布态读取用 `useCdn: false`（由 Next 缓存兜底），避免 Sanity CDN 与 Next 双层缓存导致发布后短暂旧内容；预览态同样直连 |
| 环境变量 | `NEXT_PUBLIC_SITE_URL`、`NEXT_PUBLIC_SANITY_PROJECT_ID`、`NEXT_PUBLIC_SANITY_DATASET`、`SANITY_API_READ_TOKEN`、`SANITY_REVALIDATE_SECRET`、`SANITY_PREVIEW_SECRET`、`RESEND_API_KEY`、`ENQUIRY_TO_EMAIL`、`ENQUIRY_FROM_EMAIL` |
| CORS | 只允许 `https://www.flaiafood.com`、Vercel 预览域名、`http://localhost:3000` |
| Studio | 嵌入 `/studio`，中文界面（`@sanity/locale-zh-hans`）；客户用 Sanity 账号登录；不额外做公开写接口 |
| 角色 | 客户 Organization Owner；团队 Administrator；客户日常维护用 Editor；Translator 视套餐；Viewer 供审阅 |
| 备份 | 定期 `sanity dataset export production`；上线前导出一次基线 |

客户端代码中只能出现 `NEXT_PUBLIC_*`；读 token、webhook secret、preview secret、Resend key 全部只放服务端环境变量。

### 4.2 Schema 清单

| Schema | 文档数 | 类型 | 关键字段 | 对应参考站内容 |
|---|---:|---|---|---|
| `siteSettings` | 1 | 单例，字段级 | `siteName`、`siteUrl`、`indexable`、`email`、`phones`、`address`、`copyright`、`localeCopy[]`、`languageLabels[]`、`socialLinks[]` | `site.config.json`、`social-config.js`；品牌/邮箱按 Phase 0 决策替换 |
| `homePage` | 3 | 文档级 | `seo`、`banner`、`buyerStrip`、`company`、`productsSection`、`technical`、`applicationsSection`、`documents`、`faq`、`blogBand` | `index.html` |
| `aboutPage` | 3 | 文档级 | `seo`、`intro`、`main`、`gallery`、`rnd`、`steps` | `about.html` |
| `productsPage` | 3 | 文档级 | `seo`、`intro`、`sidebarTitle`、`enquiryCard`、`gridTitle` | `products.html` |
| `productFamily` | 11 | 语言中立 | `code`、`eNumber`、`group`、`groupLabel{en,ru,ar}`、`order`、`image`、`applicationKeys`、`relatedCodes`、`searchKeywords?` | 产品页/产品列表/应用页共享事实 |
| `productPage` | 33 | 文档级 | `family`、`slug`、`seo`、`hero`、`overview`、`specification`、`applications`、`documents`、`gallery`、`faq`、`relatedTitle` | `product-*.html` |
| `applicationsPage` | 3 | 文档级 | `seo`、`intro`；6 张卡片由 `applicationPage` 自动生成 | `applications.html` |
| `applicationPage` | 18 | 文档级 | `key`、`slug`、`seo`、`title`、`lead`、`cardSummary`、`homeSummary`、`hero`、`points`、`selection`、`brief`、`steps` | `application-*.html` |
| `qualityPage` | 3 | 文档级 | `seo`、`intro`、`support`、`documentation`、`halal`、`gallery`、`packaging` | `quality.html` |
| `blogIndexPage` | 3 | 文档级 | `seo`、`intro`、`sidebarTitle`、`enquiryCard`、`emptyState`、`note` | `blog.html` |
| `blogCategory` | 4 | 字段级 | `key`、`title{en,ru,ar}`、`order` | 博客分类按钮（不含 All） |
| `blogPost` | 9 | 文档级 | `slug`、`category`、`publishedAt`、`seo`、`title`、`lead`、`sections[]`、`closingNote`、`relatedProductCodes`、`relatedApplicationKey` | 3 篇文章 × 3 语种 |
| `contactPage` | 3 | 文档级 | `seo`、`intro`、`aside`、`formCopy`、`success`、`error`、`noscript` | `contact.html`；新表单为 Serverless |
| `privacyPage` | 3 | 文档级 | `seo`、`intro`、`sections[]` | `privacy.html`；需按 Serverless 表单改写 |
| `notFoundPage` | 0–1 | 可选 | `title`、`lead`、`actions` | `404.html` / `build.ps1` `$extraPages` |

**总数核对**：可路由页面文档 84 个（28 × 3）；另有 11 个产品家族、4 个分类、1 个设置。`enquiry` 不建模、不建路由。

**对象类型**：

- `seo`：`title`（必填）、`description`（必填）、`ogType`（默认 `website`）、`publishedAt`（仅博客）、`noindex`（默认 false）。
- `localizedString` / `localizedText`：`{en, ru, ar}`，仅用于设置/分类/产品分组标签。
- `imageWithAlt`：`image`（hotspot）、`alt`（必填）、`caption`。
- `dataRow`：`label` + `value`（2 列）或 `cells[3]`（3 列，应用评估/文档表）。
- `faqItem`：`question` + `answer`（answer 用短 Portable Text 或纯文本，按现有渲染）。
- `cta`：`label` + `href` + `variant`（`primary` / `secondary` / `text`）。

### 4.3 字段映射

#### 4.3.1 `siteSettings`

| 字段 | 类型 | 映射参考站来源 |
|---|---|---|
| `siteName` / `siteUrl` / `indexable` | string / url / boolean | `site.config.json` 第 2–4 行 |
| `email` / `phones[]` | string / array | 第 8–12 行 |
| `address` | text（按行） | `addressHtml` 第 17 行；CMS 存纯文本，渲染时换行 |
| `copyright` / `brandAlt` / `menuIcon` / `topIcon` | string | 第 13–16 行 |
| `localeCopy[]` | array（3 项） | 第 20–143 行：`lang`、`dir`、`ogLocale`、`summary`、`summaryAria`、`skip`、`utility`、`emailLabel`、`brandAria`、`navAria`、`menu`、`quote`、`quoteHref`、`nav{}`、`closing{}`、`footer{}` |
| `languageLabels[]` | array | 第 144–148 行 |
| `socialLinks[]` | array | `social-config.js` 的 5 个平台；Phase 0 已定先保留空 URL 占位 |

> **Phase 0 品牌替换**：`siteName` 用 `Flaia`；`siteUrl` 用 `https://www.flaiafood.com`（以最终主域为准）；`email` 用 `sales@flaiafood.com`；`copyright` 用 `Hainan Flaia Industry Co., Ltd.`；`localeCopy` 中所有 `FALAIYA`/旧品牌字符串替换为 `Flaia`；电话、地址沿用参考站。`bucent@toabes.com` 不进入任何公开字段。
>
> 注意：`addressHtml` 目前带 `<br>`；CMS 改为 `address` 多行文本，渲染组件按行输出 `<br>`，避免客户输入 HTML。

#### 4.3.2 `homePage`

| 区块 | 字段 | 参考站位置（`index.html`） |
|---|---|---|
| 轮播 | `banner.slides[5]{image,alt,label}`、`kicker`、`titleLines[]`、`leadLines[]`、`actions[2]{label,href,variant}` | 第 57–90 行 |
| 买家条 | `buyerStrip[4]` | 第 91–94 行 |
| 公司介绍 | `company{images[2],eyebrow,titleLines,positioning,body[1],bullets[3],cta}` | 第 95–116 行 |
| 产品区 | `productsSection{heading,summary,linkLabel,featured[4] refs,rangeTitle}` | 第 117–168 行；11 个索引由 `productFamily` 自动生成 |
| 技术支持 | `technical{titleLines,body,bullets[3],cta,images[2],caption}` | 第 169–190 行 |
| 应用区 | `applicationsSection{heading,summary,linkLabel,featureImage,featureCaption,applicationKeys[6]}` | 第 191–230 行 |
| 文档区 | `documents{titleLines,body,cta,items[3]{abbr,label}}` | 第 231–248 行 |
| FAQ | `faq[3]{question,answer}` | 第 249–276 行 |
| 博客区 | `blogBand{heading,summary,linkLabel}`；文章卡片按当前语种最新 3 篇自动查询 | 第 277–314 行 |

#### 4.3.3 `productFamily`（语言中立，11 个）

| 字段 | 类型 | 说明 |
|---|---|---|
| `code` | string | `gms`、`datem`…；用于 slug/查询 |
| `eNumber` | string | `E471`、`E472e`、`Grade-specific` 等 |
| `group` | enum | `glycerides` / `polyglycerol` / `lactylates` / `direct` |
| `groupLabel` | `{en,ru,ar}` | 侧栏分组标题（如“Glycerides & Derivatives”） |
| `order` | number | 产品列表/侧栏顺序 |
| `image` | image | 主图与产品卡图资产；alt/caption 放在各语种 `productPage` 中本地化 |
| `applicationKeys` | string[] | `bakery`、`dairy`…；决定产品卡 `data-apps` 与应用页产品卡 |
| `relatedCodes` | string[] | 相关产品；当前 2–4 个 |
| `searchKeywords` | string[]（可选） | 补充俄文/阿文搜索词；默认由 code + 全名 + E 号自动派生 |

产品卡上的 `data-search` 由 `code + fullName + eNumber + 可选 searchKeywords` 自动拼接，保证与现有搜索行为一致；俄文/阿文额外拼当前语种 `fullName`（现有 `data-search` 已含本地化全名）。

#### 4.3.4 `productPage`（33 个）

| 区块 | 字段 | 参考站位置（以 `product-gms.html` 为例） |
|---|---|---|
| 摘要 | `family`、`slug`、`seo`、`hero{image（引用 family 资产）,alt,caption,brandLabel,code,fullName,identityTag,focus,facts[3],gradeNote}` | 第 55–153 行 |
| 概览 | `overview{title,lead,tableRows[2],characteristicsTitle,characteristics[3],useTitle,useBody[2],note}` | 第 154–195 行 |
| 规格 | `specification{title,specRows[5],packagingTitle,packagingRows[3],scopeNote,note,checklistTitle,checklistIntro,checklistRows[4]}` | 第 196–325 行 |
| 应用 | `applications{title,lead,evalTitle,evalRows[4],note,pillKeys[]}` | 第 326–387 行 |
| 文档 | `documents{title,lead,rows[3]{name,purpose,requestLabel}}` | 第 388–437 行 |
| 图片 | `gallery{title,images[1–3]{image,alt,caption}}` | 第 438–449 行 |
| FAQ | `faq{title,items[2]{question,answer}}` | 第 450–470 行 |
| 相关 | `relatedTitle`；产品由 `productFamily.relatedCodes` 自动生成 | 第 471–501 行 |

`hero.facts` 的第三项是应用链接，存 `applicationKeys`，渲染为当前语种的链接文本；`identityTag` 是本地化字符串（如 `E471 · Identity reference` / `E471 · Идентификация` / `E471 · مرجع الهوية`）。

`scopeNote` 是产品合规说明（如 `data-review="P-gms"`），Phase 0 已定保留现有免责声明、法务审阅在上线后，因此做成 CMS 的**受控字段**：必填、字段说明写清用途、预置现有文案；客户可修订，但 Studio 预览会提示不得删除。

```ts
// sanity/schemaTypes/documents/productPage.ts（节选）
import {defineField, defineType} from 'sanity';

export const productPage = defineType({
  name: 'productPage',
  title: '产品页面',
  type: 'document',
  fields: [
    // language 字段由 documentInternationalization 插件注入，不在这里手写
    defineField({
      name: 'family',
      type: 'reference',
      to: [{type: 'productFamily'}],
      validation: (r) => r.required(),
    }),
    defineField({name: 'code', type: 'string', readOnly: true, hidden: true}), // 与 family.code 一致
    defineField({name: 'slug', type: 'slug', options: {source: 'code'}}),
    defineField({name: 'seo', type: 'seo'}),
    defineField({
      name: 'hero',
      type: 'object',
      fields: [
        {name: 'fullName', type: 'string'},
        {name: 'identityTag', type: 'string'},
        {name: 'focus', type: 'text', rows: 2},
        {name: 'gradeNote', type: 'text', rows: 2},
        {
          name: 'facts',
          type: 'array',
          of: [{
            type: 'object',
            fields: [
              {name: 'label', type: 'string'},
              {name: 'value', type: 'string'},
              {name: 'applicationKeys', type: 'array', of: [{type: 'string'}]},
            ],
          }],
          validation: (r) => r.length(3),
        },
      ],
    }),
    defineField({name: 'overview', type: 'object', fields: [/* ... */]}),
    defineField({name: 'specification', type: 'object', fields: [/* ... */]}),
    defineField({name: 'faq', type: 'object', fields: [/* ... */]}),
    // ...
  ],
  preview: {select: {title: 'hero.fullName', subtitle: 'language'}},
});
```

> 示例只表达字段形状；完整 schema 按 4.3.4 的表逐项补齐。`validation` 的行数限制是防止客户把表格改到破坏布局的最后一道闸。

#### 4.3.5 `applicationPage`（18 个）

| 区块 | 字段 | 参考站位置 |
|---|---|---|
| 头部 | `key`、`slug`、`seo`、`title`、`lead`、`cardSummary`（总览卡短句）、`homeSummary`（首页应用卡文案）、`image{image,alt}`、`placeholder{title,description,note}` | `application-bakery.html` 第 55–80 行；`applications.html` 卡片短句；`index.html` 应用列表 |
| 选型要点 | `points[3]{title,body}` | 第 81–105 行 |
| 讨论产品 | `selection{title,note,rows[3–5]{family,focus}}` | 第 106–140 行 |
| 询盘清单 | `brief{title,body,ctaLabel}` | 第 141–150 行 |
| 产品卡 | `grid{title,note}`；产品由 `productFamily.applicationKeys` 自动筛选 | 第 151–220 行 |
| 评估步骤 | `stepsTitle`、`steps[3]{title,body}` | 第 221 行以后 |

当前 6 个应用的产品卡数量为 5/4/3/4/4/5，必须与 `productFamily.applicationKeys` 推导结果一致；这是内容导入后的自动校验项。

#### 4.3.6 `blogPost`（9 个）

| 字段 | 类型 | 说明 |
|---|---|---|
| `slug` / `language` | slug / string | 三语共用 slug |
| `category` | reference `blogCategory` | 分类 key |
| `publishedAt` | date | 参考站 `2026-12-13` 等；`<time datetime>` 用 ISO |
| `seo` | object | title/description/ogType=`article` |
| `title` / `lead` | string / text | 文章标题与导语 |
| `sections[]` | array `{heading, body}` | body 为受限 Portable Text（`normal`、`h2`、`ul`）；文章目录由 `sections[].heading` 自动生成 |
| `closingNote` | text | 文末小注 |
| `relatedProductCodes[]` | string[] | 3 个相关产品 |
| `relatedApplicationKey` | string | 相关应用（可选，如报价文章没有） |

“More Articles” 不建模，按当前语种最新 2 篇自动查询；“Related Application” 没有时整块隐藏。

#### 4.3.7 其他页面

| Schema | 字段 |
|---|---|
| `aboutPage` | `seo`、`intro{title,lead}`、`main{image,alt,caption,title,body[3]}`、`gallery[2]`、`rnd{title,note}`、`steps[3]{title,body}` |
| `qualityPage` | `seo`、`intro`、`support{image,alt,caption,title,body,scopeNote}`、`documentation{title,sideNote,cards[3],note}`、`halal{title,sideNote,cards[3],note}`、`gallery[2]`、`packaging{title,rows[5],note}` |
| `productsPage` | `seo`、`intro{title,lead}`、`sidebarTitle`、`enquiryCard{title,body,buttonLabel,email}`、`gridTitle`；产品卡自动生成 |
| `applicationsPage` | `seo`、`intro{title,lead}`；6 张卡片从 `applicationPage` 的标题/简述/图片自动生成 |
| `blogIndexPage` | `seo`、`intro`、`sidebarTitle`、`enquiryCard`、`emptyState{title,body,buttonLabel}`、`note`；分类与文章自动生成 |
| `contactPage` | `seo`、`intro`、`aside{title,note}`、`formCopy{requestOptions[4],consentLabel,note,submitLabel}`、`success{title,note}`、`error{network,validation,server}`、`noscript`；联系信息来自 `siteSettings`；提交到 `/api/enquiry`，不再 mailto |
| `privacyPage` | `seo`、`intro`、`sections[4]{heading,body}`（Portable Text）；必须按 Serverless 表单与邮件服务改写 |

> `enquiry` 不建模、不建路由；`/enquiry` 由 `not-found.tsx` 返回 404。

#### 4.3.8 校验与布局约束

Sanity `validation` 必须承担“防止客户把布局改塌”的职责：

- 首页轮播 `slides`：当前 5 张；允许 1–8，但少于 2 张时轮播组件隐藏自动播放。
- 首页 `featured`：**恰好 4 个**（CSS 类 `featured-four`）；多于/少于会改变网格。
- 首页 `applicationKeys`：**恰好 6 个**（`application-grid` 当前 3×2）。
- 应用页 `points`/`steps`：各 3 条；`selection.rows` 3–5 条；产品卡数量由产品家族自动决定，不由编辑手填。
- 产品页 `facts`：3 条；FAQ 2 条；相关产品 2–4 个；规格/包装/清单/评估表行数分别保持 5/3/4/4，允许增行但需预览确认。
- 图片 `alt` 必填；链接 `href` 只允许站内相对路径或 `https:`；社交 URL 允许空（渲染为占位）。
- 免责声明、`scopeNote`、隐私政策 `sections`、表单同意文案为必填；法务审阅在上线后，但不得留空或删除。
- SEO title/description 必填；超长只给 warning，不阻断（参考站标题有超过 60 字符的）。
- 产品/应用/博客文档的 `language` 由插件注入；业务表单中隐藏/只读（按插件配置），避免客户误改。

### 4.4 Studio 嵌入方式

**路由**：`app/(studio)/studio/[[...tool]]/page.tsx`，URL 为 `/studio`。`(studio)` 是路由组，不影响 URL；站点在 `(site)/[locale]`，两者不共享站点 Header/Footer。

```tsx
// app/(studio)/studio/[[...tool]]/page.tsx
import {NextStudio} from 'next-sanity/studio';
import config from '../../../../sanity.config';

export const dynamic = 'force-static';
export {metadata, viewport} from 'next-sanity/studio';

export default function StudioPage() {
  return <NextStudio config={config} />;
}
```

```ts
// sanity.config.ts（节选）
import {defineConfig} from 'sanity';
import {structureTool} from 'sanity/structure';
import {presentationTool} from 'sanity/presentation';
import {visionTool} from '@sanity/vision';
import {documentInternationalization} from '@sanity/document-internationalization';
import {zhHansLocale} from '@sanity/locale-zh-hans';
import {schemaTypes} from './sanity/schemaTypes';
import {structure} from './sanity/structure';
import {locations} from './sanity/presentation';

export default defineConfig({
  name: 'flaia',
  title: 'Flaia 内容管理',
  basePath: '/studio',
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID!,
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET!,
  plugins: [
    structureTool({structure}),
    presentationTool({
      previewUrl: {previewMode: {enable: '/api/draft-mode/enable'}},
      resolve: {locations},
    }),
    documentInternationalization({
      supportedLanguages: [
        {id: 'en', title: 'English'},
        {id: 'ru', title: 'Русский'},
        {id: 'ar', title: 'العربية'},
      ],
      schemaTypes: [
        'homePage', 'aboutPage', 'productsPage', 'productPage',
        'applicationsPage', 'applicationPage', 'qualityPage',
        'blogIndexPage', 'blogPost', 'contactPage', 'privacyPage',
      ],
    }),
    ...(process.env.NODE_ENV === 'development' ? [visionTool()] : []),
    zhHansLocale(),
  ],
  schema: {types: schemaTypes},
});
```

**Middleware 排除**：`/studio`、`/api`、`/_next`、静态资源不进入 `next-intl` 中间件，否则 `/studio` 会被当成 locale 路由。

**Desk 结构**（给非技术客户）：

```text
网站内容
  首页（按语言）
  关于我们
  质量与供应
  应用总览
  博客首页
  联系我们
  隐私政策
产品
  产品家族（语言中立，11 个）
  产品页面（按语言，33 个）
应用
  应用页面（按语言，18 个）
博客
  文章（按语言，9 个）
  分类（4 个）
设置
  站点设置
```

- 用 `structureTool` 的 `structure` 自定义列表，按 `_type` + `language` 过滤、按 `order`/`publishedAt` 排序。
- `siteSettings` 用固定 `documentId` 做单例，`document.actions` 隐藏删除/复制。
- 隐藏 `translation.metadata` 和系统类型；产品家族列表显示 `code + eNumber`。
- 中文 UI + 字段 `description` 用中文写“这段对应网站哪个位置”；英文/俄文/阿文内容本身仍用各自语言。
- 客户日常维护角色用 Editor；Organization Owner 由客户指定；不暴露 dataset 设置、token、webhook。

**安全**：
- `/studio` 只允许 Sanity 登录用户；`robots.txt` 与页面 metadata 都 `noindex`。
- 不给浏览器下发写 token；读 token 只在 Server Components/Route Handlers 使用。
- CORS 只列生产域名、Vercel 预览域名、localhost。
- 建议开 Vercel 的 Deployment Protection 保护预览域名。

### 4.5 数据查询与替换点

| 替换点 | 参考站来源 | 目标组件/文件 | 查询与 tag |
|---|---|---|---|
| Utility/Header/Nav/Footer/Closing/LanguageSwitch | `site.config.json`、`build.ps1` | `components/layout/*` | `siteSettings`；tag `settings` |
| 首页全部区块 | `index.html` | `app/(site)/[locale]/page.tsx` | `homePage` + `productFamily` + `applicationPage` + 最新 `blogPost`；tag `page:home:<locale>`、`settings`、`product-list:<locale>`、`application-list:<locale>`、`blog-list:<locale>` |
| 产品目录（移动 + 桌面两套） | 33 个产品页内联 | `ProductDirectory` | `productFamily[]`；tag `product-list:<locale>`、`family:<code>` |
| 产品列表卡片/筛选 | `products.html` | `ProductsPage` + `ProductFilters`（client） | `productPage[]` 摘要 + `productFamily[]`；tag `product-list:<locale>` |
| 产品详情 6 张表/FAQ/相关 | `product-*.html` | `ProductPage` | `productPage` by `slug + language` + `family`；tag `product:<code>:<locale>`、`family:<code>` |
| 应用总览 6 卡 | `applications.html` | `ApplicationsPage` | `applicationPage[]`；tag `application-list:<locale>` |
| 应用详情/产品卡 | `application-*.html` | `ApplicationPage` | `applicationPage` by `key + language` + `productFamily[]`；tag `application:<key>:<locale>`、`product-list:<locale>` |
| 博客列表/分类/空状态 | `blog.html` | `BlogPage` + `BlogFilter`（client） | `blogPost[]` + `blogCategory[]`；tag `blog-list:<locale>` |
| 博客文章/相关/更多 | `blog-*.html` | `BlogPostPage` | `blogPost` by `slug + language` + 最新文章；tag `blog:<slug>:<locale>`、`blog-list:<locale>` |
| 联系信息/表单选项 | `contact.html`、`site.js` | `ContactPage` + `EnquiryForm`（client） | `siteSettings` + `productFamily[]` + `applicationPage[]`；tag `settings`、`product-list:<locale>`、`application-list:<locale>` |
| 询盘提交 | `site.js` 的 mailto 草稿 | `app/api/enquiry/route.ts` | 不经过 Sanity；`zod` 校验 → Resend/SMTP → JSON 响应 |
| SEO `<head>` | `pages.json` + `build.ps1` | `generateMetadata` | 文档 `seo` 字段；tag 同页面 |
| JSON-LD/Breadcrumb | `build.ps1` | `JsonLd` / `Breadcrumbs` | `siteSettings` + 页面标题/日期；tag 同页面 |
| sitemap.xml | `build.ps1` | `app/sitemap.ts` | 全部可索引 slug；tag `sitemap` |
| robots.txt | `build.ps1` | `app/robots.ts` | `siteSettings.indexable`；tag `settings` |
| 社交链接 | `social-config.js` | `SocialLinks` | `siteSettings.socialLinks`；tag `settings` |
| 应用图片占位 | `site.js` 的 `data-image-slot` | `ApplicationImage`（client fallback） | `applicationPage.image`；tag `application:<key>:<locale>` |

**查询实现要点**：

- 服务端统一走 `sanityFetch({query, params, tags})`；查询用 `defineQuery` + `sanity typegen generate` 生成类型。
- 产品/应用引用只查语言中立 key，再按当前 locale 取对应文档；不要跨语种引用。
- 客户端组件只接收已序列化的最小数据（产品卡数组、分类计数、选项列表），不要把整个 Sanity client 打进浏览器包。
- 列表页避免 N+1：产品列表/应用卡片用一次 GROQ 取齐字段；详情页一次查询取文档 + 引用。

### 4.6 草稿预览方式

**方案：Sanity Presentation Tool + Next.js Draft Mode，不做 Visual Editing 覆盖层（Phase 0 P0-12 A）。**

流程：

1. 编辑在 Studio 打开某文档，点击 Presentation 面板。
2. `presentationTool` 通过 `previewUrl.previewMode.enable = '/api/draft-mode/enable'` 打开启用草稿的 URL。
3. `/api/draft-mode/enable` 校验 `SANITY_PREVIEW_SECRET`，调用 `draftMode().enable()`，重定向到文档对应路径。
4. 页面 `sanityFetch` 检测 `draftMode().isEnabled`：
   - `perspective: 'drafts'`，读到未发布草稿；
   - `cache: 'no-store'`，不写 Next 缓存；
   - 页面 metadata 加 `robots: noindex`。
5. 不做 `<VisualEditing />`、不注入 Stega 编辑覆盖层；客户在 Studio 表单里编辑，在 Presentation iframe 中看结果。

```ts
// app/api/draft-mode/enable/route.ts
import {draftMode} from 'next/headers';
import {redirect} from 'next/navigation';

export async function GET(req: Request) {
  const url = new URL(req.url);
  if (url.searchParams.get('secret') !== process.env.SANITY_PREVIEW_SECRET) {
    return new Response('Invalid preview token', {status: 401});
  }
  (await draftMode()).enable();
  redirect(url.searchParams.get('redirect') || '/');
}
```

```ts
// lib/sanity/fetch.ts（示意）
import {draftMode} from 'next/headers';
import {client} from './client';

export async function sanityFetch<T>({query, params = {}, tags}: {
  query: string;
  params?: Record<string, unknown>;
  tags: string[];
}): Promise<T> {
  const {isEnabled} = await draftMode();
  return client.fetch<T>(query, params, isEnabled
    ? {cache: 'no-store', perspective: 'drafts'}
    : {next: {revalidate: 3600, tags}});
}
```

**Presentation 路径映射**：

```ts
// sanity/presentation.ts（示意）
const prefix = (lang: string) => (lang === 'en' ? '' : `/${lang}`);

export const locations = {
  homePage: ({document}: any) => ({href: `${prefix(document.language) || '/'}`}),
  aboutPage: ({document}: any) => ({href: `${prefix(document.language)}/about`}),
  productPage: ({document}: any) => ({href: `${prefix(document.language)}/products/${document.slug}`}),
  applicationPage: ({document}: any) => ({href: `${prefix(document.language)}/applications/${document.key}`}),
  blogPost: ({document}: any) => ({href: `${prefix(document.language)}/blog/${document.slug}`}),
  // ...其他固定页面
};
```

**预览边界**：

- 客户审阅直接登录 Studio 用 Presentation；不额外做公开预览链接。
- 草稿页不进入 sitemap、不被搜索引擎索引；Vercel 预览域名再加一层访问保护。
- 草稿态禁用缓存，发布态才走 ISR；两者不能共用同一个缓存条目。
- 若后续要“分享给未登录客户看”，用 Vercel 预览链接 + 签名 URL，不要暴露 draft-mode secret。

### 4.7 发布后按需刷新（revalidate）

**Sanity Webhook 配置**：

| 项 | 值 |
|---|---|
| URL | `https://www.flaiafood.com/api/revalidate` |
| Dataset | `production` |
| Trigger | Create / Update / Delete |
| Filter | `_type in ["siteSettings","homePage","aboutPage","productsPage","productFamily","productPage","applicationsPage","applicationPage","qualityPage","blogIndexPage","blogCategory","blogPost","contactPage","privacyPage"] && !(_id in path("drafts.**"))` |
| Projection | `{_type, _id, language, "slug": slug.current, "code": family->code, "key": key, operation}` |
| Secret | `SANITY_REVALIDATE_SECRET`（与 `parseBody` 一致） |
| API version | `2026-12-16` |

> 过滤草稿很重要：Sanity 的草稿也会触发 webhook，若不过滤，编辑每次保存都会刷新生产缓存。

**Tag 设计**：

| Tag | 使用位置 | 失效场景 |
|---|---|---|
| `settings` | 所有布局/联系信息/社交/robots | 改站点设置 |
| `page:<type>:<locale>` | 对应页面查询 | 改该页面 |
| `product-list:<locale>` | 产品列表、首页产品区、应用页产品卡、表单产品选项 | 改产品家族/产品页面 |
| `family:<code>` | 产品详情、产品卡、产品目录 | 改某产品家族 |
| `product:<code>:<locale>` | 产品详情 | 改某语种产品页 |
| `application-list:<locale>` | 应用总览、首页应用区、表单应用选项 | 改应用页 |
| `application:<key>:<locale>` | 应用详情 | 改某语种应用页 |
| `blog-list:<locale>` | 博客列表、首页博客区、相关文章 | 改文章/分类 |
| `blog:<slug>:<locale>` | 文章详情 | 改某篇文章 |
| `sitemap` | `app/sitemap.ts` | 任何 slug 增删改 |

**Handler（示意）**：

```ts
// app/api/revalidate/route.ts
import {revalidateTag} from 'next/cache';
import {parseBody} from 'next-sanity/webhook';
import type {NextRequest} from 'next/server';

type Payload = {
  _type: string;
  language?: 'en' | 'ru' | 'ar';
  slug?: string;
  code?: string;
  key?: string;
};

export async function POST(req: NextRequest) {
  const {isValidSignature, body} = await parseBody<Payload>(
    req,
    process.env.SANITY_REVALIDATE_SECRET!,
  );
  if (!isValidSignature || !body) {
    return Response.json({ok: false}, {status: 401});
  }

  const tags = new Set<string>(['sitemap']);

  if (body._type === 'siteSettings') tags.add('settings');
  if (body.language) tags.add(`locale:${body.language}`);

  if (body._type === 'productFamily' && body.code) {
    tags.add(`family:${body.code}`);
    tags.add('product-list:en');
    tags.add('product-list:ru');
    tags.add('product-list:ar');
  }
  if (body._type === 'productPage' && body.code && body.language) {
    tags.add(`family:${body.code}`);
    tags.add(`product:${body.code}:${body.language}`);
    tags.add(`product-list:${body.language}`);
  }
  if (body._type === 'applicationPage' && body.key && body.language) {
    tags.add(`application:${body.key}:${body.language}`);
    tags.add(`application-list:${body.language}`);
  }
  if (body._type === 'blogPost' && body.slug && body.language) {
    tags.add(`blog:${body.slug}:${body.language}`);
    tags.add(`blog-list:${body.language}`);
  }
  // 其余页面：page:<type>:<language>
  if (body.language) tags.add(`page:${body._type}:${body.language}`);

  tags.forEach((tag) => revalidateTag(tag));
  return Response.json({ok: true, tags: [...tags]});
}
```

**兜底与验证**：

- 若项目启用 Next 16 的 Cache Components，`sanityFetch` 内部改用 `'use cache'` + `cacheTag` + `cacheLife` 表达同一 tag 语义，webhook 仍调用 `revalidateTag`（按 Next 16 的新签名传 profile）；tag 命名保持不变，避免接入代码分叉。
- 路由段保留 `export const revalidate = 3600`，webhook 失败时最多 1 小时自愈；博客列表/产品列表可更短（如 300 秒）。
- 发布后测试：Studio 改一个可见字段 → 发布 → 查 Vercel Function 日志 → `curl -I` 看 `x-vercel-cache` 从 `HIT` 变 `MISS` → 页面出现新值。
- 删除/取消发布：webhook 仍触发；handler 不依赖文档仍存在，按 projection 里的 `_type`/slug 失效即可。若 projection 为空，靠 1 小时兜底 + sitemap 重建。
- 新增博客/产品：`dynamicParams` 保持默认 true，首次访问按需生成；同时 `blog-list`/`product-list` tag 失效，列表立即出现链接。
- Sanity CDN：发布后 CDN 可能有秒级延迟；服务端用 `useCdn: false`，Next 缓存为准，避免二次延迟。
- 监控：Vercel 日志保留 webhook 失败记录；建议加一个只读的 `/api/revalidate` GET 健康检查（不执行失效）。
- `parseBody` 默认会等待 3 秒处理 Content Lake 最终一致性；Sanity webhook 的超时/重试设置要留足，不要把 handler 做成重 CPU 任务。

### 4.8 图片、SEO 与结构化数据

**图片**：

- 参考站 43 个资源：34 个 `.webp`、1 个 `.jpg`（`og-banner.jpg`，1200×406）、1 个 `.png`（favicon）、5 个 JS、2 个 CSS。
- 全部上传 Sanity assets，保留原文件名作为 `_id`/`originalFilename`，导入脚本记录映射；构建期 `public/assets` 保留同一份，便于像素对比。
- 字段用 `image` + `hotspot` + `alt` + `caption`；`alt` 必填。渲染用 `next/image` + Sanity loader，宽度/高度取自 `asset.metadata.dimensions`，保留现有 CSS 的 `object-fit` 与容器比例。
- 首屏第一张轮播图 `priority`；其余 `loading="lazy"`；保留现有 `fetchpriority` 语义。
- 六类应用图当前用 `data-image-slot` 指向已有通用图（`bakery-evaluation.webp`、`production.webp` 等），并非空占位。CMS 初始值填这些现有图，客户拿到真实图片后直接替换；只有字段为空时才显示现有 SVG 占位。
- 产品图存在重复/归属待确认（`客户审核清单` P03/P04：PGMS/DATEM、SSL/CSL、CITREM/GMS 源图重复，GML 文件名冲突，蔗糖酯为 AI 示意图）。CMS 保留图片说明字段（如 “Catalogue reference · Grade appearance varies”），不把说明写死在组件里。

**SEO**：

- `SITE_URL` 统一常量/环境变量，示例 `https://www.flaiafood.com`；品牌替换后 title 形如 `... | Flaia Food Ingredients`。
- `generateMetadata` 输出 `seo.title` 的完整值，用 `title: {absolute: seo.title}`，避免 Next 的 `title.template` 二次拼接。
- canonical：只使用新 URL；英文根路径不带 `/en`，`/ru`、`/ar` 带前缀；不做旧 URL canonical。
- `alternates.languages`：`en`、`ru`、`ar`、`x-default`（英文），规则与参考站 `Get-SeoHead` 一致。
- Open Graph：`og:type`（博客 `article`）、`og:site_name`（`Flaia`）、`og:locale`（`en_US`/`ru_RU`/`ar_AR`）、`og:image`（全局 1200×406）、`og:image:width/height`；Twitter `summary_large_image`。
- 博客 `article:published_time` 用 ISO 日期。
- JSON-LD：首页 `Organization` + `WebSite`；博客 `BlogPosting`；有面包屑的内容页 `BreadcrumbList`（`enquiry` 不存在）。Organization 使用 `Hainan Flaia Industry Co., Ltd.`、`sales@flaiafood.com`、参考站电话/地址、logo、inLanguage。
- `app/sitemap.ts`：输出 84 条（28 × 3）；不包含 `enquiry`、不包含 404；初期不加 `lastmod`。
- `app/robots.ts`：`indexable` 为 true 时 Allow + Sitemap；false 时 Disallow。额外 Disallow `/studio`、`/api`。
- **不做 301/308、不写 redirects、不迁移 GSC 历史数据**。全新构建只有一套新 URL；上线前检查 sitemap 只含新 URL、hreflang 互指、canonical 自指。
- 若最终主域不是 `flaiafood.com`，只改 `SITE_URL` 与 `ENQUIRY_FROM_EMAIL`，不要散落硬编码。

### 4.9 表单与前端交互

**表单改为 Serverless API + Resend/SMTP（Phase 0 P0-09 B）**：

- 路由：`app/api/enquiry/route.ts`，`POST`，`runtime = 'nodejs'`。
- 服务端校验：`zod` schema 覆盖 `name`、`email`、`company`、`country`、`product`、`request`、`application`、`quantity`、`message`、`consent`；`honeypot` 必须为空。
- 发送：`resend.emails.send()` 或 SMTP transport；`to = ENQUIRY_TO_EMAIL`（默认 `sales@flaiafood.com`），`from = ENQUIRY_FROM_EMAIL`（需在 Resend 验证域名），`replyTo` 用访客邮箱。
- 反垃圾：蜜罐字段 + 最短填写时间 + 简单 IP 限流（`@upstash/ratelimit` 可选）；本期不上验证码，若垃圾量上升再加 Cloudflare Turnstile。
- 响应：`200 {ok:true}`；`400` 校验失败；`429` 限流；`502` 邮件服务失败。不要向前端泄露 Resend/SMTP 错误详情。
- 客户端：`EnquiryForm` 用 `fetch('/api/enquiry')` 提交；提交中禁用按钮并显示 `aria-busy`；成功显示 success 面板；失败显示可访问的错误摘要（`role="alert"`），保留已填内容。
- 产品选项从 `productFamily` 生成（11 项，带本地化全名），应用选项从 `applicationPage` 生成（6 项），Request 选项 4 项放 `messages`；URL 参数 `?product=`、`?request=`、`?application=` 的预填逻辑保留。
- 表单字段名、必填、`maxlength`、`autocomplete` 尽量与参考站一致；新增隐藏蜜罐字段，不影响视觉。提交按钮初始 `disabled`，JS 就绪后启用。
- 隐私页必须改写为“表单提交到 Vercel Serverless API，并由 Resend/SMTP 发送邮件；不用于营销，不接第三方分析”；这是上线前必须完成的文案变更（法务复审可在上线后，但事实描述必须先准确）。
- 测试：API 单测覆盖校验/限流/邮件失败；Playwright E2E 覆盖成功、校验失败、服务失败、移动端布局；Resend 测试模式或测试收件箱验证邮件。
- 不再有 mailto 草稿、`.txt` 下载、`open in mail client` 按钮。

需要组件化的交互（保持参考站行为与 ARIA）：

- `MobileMenu`（`aria-expanded`、Escape 关闭、断点 1001/1181）；
- `BannerCarousel`（5 张、7 秒、hover/focus 暂停、键盘左右、`prefers-reduced-motion`）；
- `ProductFilters`（搜索 + 应用筛选 + 重置 + 计数）；
- `BlogFilter`（分类 + 计数 + 空状态）；
- `ProductFamilyMenu`（一次只展开一个分组）；
- `TopButton`（滚动 500px 显示）；
- `ApplicationImage`（图片存在则替换占位，失败保留占位）；
- `SocialLinks`（空 URL 渲染为不可点击占位、外部链接 `rel="noopener noreferrer"`）。

App Router 下不能继续用全局 `site.js`：客户端导航不会重新执行脚本，必须改成 React 客户端组件；这是全新构建最容易漏的行为回归点。

---

## 5. 分步实施计划

### 5.1 阶段总览

| 阶段 | 改动范围 | 验收标准 | 视觉回归 | 主要风险 |
|---|---|---|---|---|
| P0 开工前提与基线 | 记录 Phase 0 决策；建页面清单；参考站截图 | 85 个新站路由清单、品牌替换清单、参考截图齐全 | 参考站 85 页 × 视口 | 基线环境字体/轮播导致不可比 |
| P1 Next.js 骨架 | 新 App Router 工程、布局、路由、404、sitemap/robots；无 301 | 85 个路由可访问；控制台无错误；sitemap 84 条 | 全量像素 + DOM 对比 | CSS 顺序、路由/语言前缀 |
| P2 模板 1:1 移植 | 12 套模板（28 个内容页 + 404）、参考站 CSS、JS 组件化 | 全量视觉 0 意外差异；Lighthouse ≥90 | 全量 | Tailwind/preflight、JS 行为 |
| P3 Sanity 项目与 Studio | 项目、dataset、schema、Studio、角色 | `/studio` 可登录；三语种可建文档；类型生成通过 | 不影响前端 | schema 过于复杂 |
| P4 内容抽取与导入 | 参考 HTML → JSON → Sanity；图片上传 | 84 页文档、11 家族、73 表/语种、图片/alt 完整 | 文本/结构 diff | 抽取选择器错、表格漏行 |
| P5 全局 + 首页接入 | 设置、布局、首页 9 个区块 | 全站外壳/首页来自 CMS；改测试文案可刷新 | 外壳全页 + 首页 | 外壳影响所有页 |
| P6 产品域接入 | 产品列表、11 产品页、目录、筛选、相关、表单选项 | 33 页产品详情；6 表齐全；筛选计数一致 | 33 页 + 产品列表 + 首页产品区 | 表格/相关产品映射 |
| P7 应用域接入 | 应用总览、6 应用页、图片占位、产品卡 | 18 页；卡片数量 5/4/3/4/4/5 一致 | 18 页 | 图片位/占位回退 |
| P8 其余内容页 + 询盘 | 关于、质量、联系、隐私、404；`/api/enquiry` + Resend；隐私改写 | 13 个路由；表单成功/失败/限流可用；邮件可达 | 13 页 | 邮件送达、垃圾提交、法务文案 |
| P9 博客域接入 | 博客列表、3 文章、分类、日期、相关 | 分类计数 3/1/1/1/0；日期三语正确 | 9 页 | Portable Text 标记差异 |
| P10 预览与发布 | Draft Mode、Presentation、webhook、tags、ISR；无 Visual Editing | 草稿只在预览可见；发布 60 秒内生效；未发布不泄露 | 不改变视觉 | 缓存失效遗漏 |
| P11 SEO/性能/上线 | hreflang、canonical、OG、JSON-LD、sitemap、robots、Lighthouse、axe、DNS、回滚 | 84 个 sitemap URL 200；指标达标；回滚演练通过 | 最终全量 | DNS/TLS、Resend 域名、回滚 |

### 5.2 各阶段详细说明

#### P0 开工前提与基线（不改代码）

- Phase 0 已确认的决策直接作为输入：单域 + `/ru`、`/ar`；无历史 URL/301/GSC；品牌 `Flaia`；内容底稿；Serverless 表单；文档级 i18n；Presentation 预览。
- 产出 `pages.manifest.json`：`{key, locale, referenceUrl, newUrl, template, viewports, masks}`，覆盖 85 个新站路由（84 个内容页 + 404）；参考站的 3 个 `enquiry` 页面不进入清单。
- 产出品牌替换清单：`FALAIYA`→`Flaia`、`Hainan Falaiya Trading Co., Ltd.`→`Hainan Flaia Industry Co., Ltd.`、`sales@falaiya.com`→`sales@flaiafood.com`、`www.falaiya.com`→`www.flaiafood.com`；电话/地址不改；`bucent@toabes.com` 不进入页面。
- 用参考站启动静态服务器（`python3 -m http.server 4173 -d website`）抓基线；保存 DOM 快照和 `pages.json` 副本。
- **验收**：清单 100% 覆盖 85 个路由；品牌替换清单评审通过；基线可在 CI 复现（固定 Playwright Docker 镜像）。

#### P1 Next.js 骨架

- 新建工程，锁定版本；配置 `next-intl`、`[locale]` 路由、根布局、`html lang/dir`、Header/Footer/Closing、404、sitemap/robots；**不配置任何 redirects**。
- 把 `site.css`/`site-applications.css` 原样复制到 `styles/`，按现有顺序引入；Tailwind 暂不进入页面。
- 实现 `localePath()` 只处理 `/`、`/ru`、`/ar` 前缀；所有内部链接走 helper，不使用 `.html`。
- **验收**：85 个路由可访问；无 hydration/console 错误；sitemap 84 条且只含新 URL；视觉全量对比 0 意外差异。
- **风险**：Next 的 CSS 注入顺序、`<Script>` 执行时机、相对路径。

#### P2 模板 1:1 移植

- 按 12 套模板移植 `<main>`（覆盖 28 个英文内容页 + 404）：首页、关于、产品列表、产品详情、应用总览、应用详情、质量、博客列表、博客文章、联系、隐私、404。
- HTML → JSX 映射：`class`→`className`、`for`→`htmlFor`、`stroke-width`→`strokeWidth`、`fetchpriority`→`fetchPriority`、`tabindex`→`tabIndex`、`maxlength`→`maxLength`、`autocomplete`→`autoComplete`；SVG、`<details open>`、内联 `style`、实体字符逐项核对。
- 保持 `body` class：`client-preview`、`product-presentation`、`product-sidebar-grouped`、`localized-parity` 按页面类型/语言输出。
- JS 全部组件化（见 4.9），保持 ARIA、断点、定时、`prefers-reduced-motion`；联系页先渲染新表单 UI，提交接口在 P8 接通。
- **验收**：全量视觉 0 意外差异；键盘/鼠标交互回归；Lighthouse ≥90；`axe` 无 critical。
- **风险**：JSX 空白折叠、非法嵌套（已抽查无 `<p>` 内块级、无嵌套 `<a>`、无重复 `id`，但需全量 `html-validate`）、细节字符。

#### P3 Sanity 项目与 Studio

- 创建项目/dataset、CORS、环境变量；实现 schema、对象类型、desk structure、Presentation 配置、中文 UI；客户 Organization 持有，团队 Administrator。
- 用 3 条示例文档验证翻译元数据、语言筛选、预览路径。
- **验收**：`/studio` 可登录；三语种新建/翻译/发布流程走通；`sanity typegen` 通过；前端无回归。
- **风险**：schema 字段过多、客户不理解分组；需要中文描述和字段级帮助。

#### P4 内容抽取与导入

- 写 `extract-html.ts`：用稳定 class/结构选择器解析参考站 88 页 `<main>`，生成中间 JSON；不修改 `website/`；`enquiry` 不导入。
- 写 `seed.ts`：固定 `_id`、`createOrReplace`；图片先上传再引用；保留原文件名映射。
- 写 `verify-counts.ts`：84 页文档、11 家族、4 分类、73 表/语种、5 轮播、4 重点产品、6 应用、3 文章、图片 alt 非空、内部链接可解析。
- 人工抽查每套模板 1 页 × 3 语种；重点核对阿拉伯文表格、俄文复数、长标题换行、品牌替换是否漏改。
- **验收**：计数与文本 diff 通过；无空必填字段；无重复 `_id`；图片全部可访问；`FALAIYA`/旧邮箱零残留。
- **风险**：HTML 选择器脆弱；表格行顺序；标题 `<br>` 丢失。

#### P5 全局 + 首页接入

- 先接 `siteSettings`（影响全站），再接 `homePage`。
- 保留 1 小时 ISR + 手动 `revalidateTag` 测试；删掉布局/首页的硬编码副本，但保留 `messages` 中的 UI 文案。
- **验收**：全站外壳和首页文案/图片来自 CMS；改测试字段后刷新生效；全量外壳页视觉 0 差异。
- **风险**：页脚产品链接顺序、语言切换目标、社交占位。

#### P6 产品域接入

- 产品列表改为 `productFamily` + `productPage` 查询；保留 `data-search`/`data-apps` 的 DOM 属性（由数据派生）。
- 11 个产品页接 6 张表、FAQ、相关产品、图片；侧栏移动/桌面两套结构保留。
- 表单产品选项由 `productFamily` 生成。
- **验收**：33 页产品详情；表格行数/文本与参考站一致；筛选结果与计数一致；相关产品正确；视觉 0 差异。
- **风险**：E 号/形态/应用标签漂移；表格 3 列映射；相关产品跨语种。

#### P7 应用域接入

- 6 个应用页 + 总览；产品卡由 `applicationKeys` 推导；图片字段为空时保留占位。
- **验收**：18 页；产品卡数量与参考站一致；图片说明/占位文案一致；视觉 0 差异。
- **风险**：图片位当前指向通用图而非空占位；客户替换图片后比例变化。

#### P8 其余内容页 + 询盘 Serverless

- 关于、质量、联系、隐私、404；联系信息统一来自 `siteSettings`，品牌/邮箱使用 Phase 0 值。
- 实现 `app/api/enquiry/route.ts`：`zod` 校验、蜜罐、限流、Resend/SMTP、错误码；`EnquiryForm` 改为 `fetch` 提交。
- 改写隐私政策：表单提交到服务器、由邮件服务发送、不用于营销；保留参考站“无分析/Cookie”表述。
- **验收**：13 个路由；表单成功邮件可达；校验失败/服务失败/限流都有可访问提示；无 mailto/下载残留；隐私文案与行为一致；视觉 0 差异。
- **风险**：发件域名未验证、邮件进垃圾箱、法务文案、表单下拉顺序。

#### P9 博客域接入

- 博客列表、分类、3 篇文章、日期、相关产品/应用、更多文章。
- Portable Text 只允许 `normal`、`h2`、`ul`；文章目录由 sections 自动生成；日期格式不能直接用 `Intl.DateTimeFormat` 的默认输出（en-US 会得到 `December 13, 2026`，俄文会带 `г.`），要用 `formatToParts` 固定 day/month/year 顺序，逐语种核对与参考站 `13 December 2026` / `13 декабря 2026` / `13 ديسمبر 2026` 完全一致。
- **验收**：分类计数 3/1/1/1/0；筛选/空状态；文章目录锚点；三语日期；视觉 0 差异。
- **风险**：PT 生成多余 `<p>`；日期时区；未来英文先行文章的缺失翻译。

#### P10 预览与发布

- Draft Mode、Presentation、webhook、tags、ISR、删除/取消发布；**不做 Visual Editing/Stega 覆盖层**。
- **验收**：草稿只在预览可见；发布 60 秒内生产更新；取消发布后页面/列表/sitemap 正确；坏签名 401；草稿不触发生产刷新。
- **风险**：Sanity CDN、webhook 过滤、tag 漏加、sitemap 缓存。

#### P11 SEO/性能/上线

- hreflang、canonical、OG、JSON-LD、sitemap、robots；Lighthouse 性能/SEO/可访问性 ≥90；axe；浏览器矩阵；DNS/Vercel 切换与上一版部署回滚。
- **验收**：84 个 sitemap URL 全部 200；无 redirects/重定向链；hreflang 互指、canonical 自指；移动/桌面视觉 0 差异；回滚演练通过。
- **风险**：DNS/TLS、Vercel 域名、Resend 域名验证、缓存预热。

### 5.3 逐页截图比对方法（视觉回归）

**基线环境**：

- 参考站：`python3 -m http.server 4173 -d website`（无 Node 依赖，作为视觉/内容底稿）。
- 新站：`pnpm build && pnpm start`，本地 3000 或 Vercel Preview。
- Playwright 固定 Docker 镜像（`mcr.microsoft.com/playwright`），固定 Chromium 版本；Linux 字体差异要先确认（Arial 可能回退到 Liberation Sans，需安装微软核心字体或接受 DOM 对比为主）。

**页面清单**：

- 用 P0 的 `pages.manifest.json` 驱动，不手写 URL；每个逻辑页面 `key` 同时有 `referenceUrl`、`newUrl`、`locale`、`template`。
- 85 页 × 3 个核心视口：`1440×900`（桌面）、`834×1112`（平板）、`390×844`（手机）；RU/AR 额外在 `1180` 与 `1182` 宽度各截一张（导航断点 1181）；EN 额外在 `1000` 与 `1002` 宽度各截一张（断点 1001）。
- 首屏与全页各一张：全页用于布局/间距，首屏用于 sticky header 与轮播。

**稳定性处理**：

- `reducedMotion: 'reduce'`：现有 `banner-carousel.js` 会暂停自动轮播；同时 `prefers-reduced-motion` 也会关闭平滑滚动。
- 等待 `networkidle`；滚动到底再回顶，触发所有 `loading="lazy"` 图片；等待 `img.complete`。
- 截图前注入 `*{animation:none!important;transition:none!important;caret-color:transparent!important}`；不改变布局。
- 关闭语言下拉（默认关闭）、表单成功面板（默认隐藏）、筛选默认值（空）、博客分类默认 All。
- 固定 `locale`/`timezoneId`，避免日期/数字格式漂移；博客日期是静态日期，不受影响。
- 阿拉伯文使用同一镜像与字体；若字形渲染仍有差异，以 DOM 文本 + 人工复核为准。

**对比规则**：

- 像素：`threshold: 0.2`、`maxDiffPixelRatio: 0.001`；任何超过阈值的图都进人工复核；目标为 0 未解释差异。
- DOM：每页保存 `{title, meta description, canonical, hreflang, h1/h2/h3 文本, 所有表格单元格文本, img alt/src, 主要链接文本}`；文本归一化空白后比较。
- 允许的差异：URL/href 按参考站→新路径映射变化（例如 `/product-gms.html` → `/products/gms`）；`className` 在源码中不同但 DOM class 相同；Next 注入的 `data-*`/注释不算视觉差异。**不允许**：文案、字号、颜色、间距、图片裁切、表格列宽、RTL 方向变化。
- 差异报告：生成并排图 + 叠加图 + diff 图；按页面/视口汇总；修复后重跑。

**基线与产物存储**：

- 85 页 × 多视口的全页 PNG 体积可能上百 MB，不建议全部进 Git；基线放 CI artifact 或对象存储，仓库只保留 12 个关键页面（首页、产品列表、产品详情、应用详情、博客文章、联系页 × 桌面/手机）的黄金图。
- CI 在 PR 上跑参考站 vs 新站对比；失败阻断合并；`--update-snapshots` 只允许人工确认后执行。

**逐页验收节奏**：

- P1/P2：全量 85 页 × 3 视口，作为全新构建门槛。
- P5：全站外壳（每页 header/footer/closing）+ 首页；因为设置影响所有页。
- P6：33 个产品页 + 产品列表 + 首页产品区。
- P7：18 个应用页 + 应用总览。
- P8：13 个其余页面 + 表单状态。
- P9：9 个博客页。
- P11：最终全量 + 表单成功/失败 + 关键交互录屏/手工验收。

### 5.4 风险清单

| # | 风险 | 影响 | 缓解 |
|---:|---|---|---|
| 1 | 参考站是静态 HTML，全新构建工作量大 | 工期/报价失真 | 把 P1/P2 作为独立前置；按 12 套模板拆分 |
| 2 | 路由/语言前缀配置错误（`/ru`、`/ar`、无 `/en`） | 语言切换/hreflang 错 | P0 清单驱动；P1 全量路由测试；DOM 校验 |
| 3 | Tailwind preflight 重置样式 | 全站视觉崩 | 页面不引入 Tailwind；只引 theme/utilities；逐页 diff |
| 4 | 全局 `site.js` 在 App Router 导航后不执行 | 菜单/筛选/表单失效 | 全部改成客户端组件；交互回归清单 |
| 5 | HTML → JSX 空白/属性/实体差异 | 细节视觉差异 | 全量 DOM+像素 diff；`html-validate` |
| 6 | `site.css` 层叠顺序变化 | 样式覆盖错乱 | 原样复制、固定 import 顺序；applications 单独引入 |
| 7 | 产品事实/E 号/应用标签漂移 | 内容错误 | `productFamily` 单一来源；导入后校验 |
| 8 | 产品表格结构被客户改乱 | 布局塌陷 | 类型化行 schema + 行数校验 + 预览 |
| 9 | 六类应用图未提供/AI 图归属 | 图片错误/合规 | 初始沿用现有通用图；保留说明；客户替换；P03/P04 核对 |
| 10 | 品牌替换漏改（旧品牌/旧邮箱残留） | 信任/合规问题 | 全局品牌替换清单；导入后 grep 校验 `FALAIYA`、`falaiya.com`、`bucent@` |
| 11 | 参考站业务条款未重新核验 | 合规/纠纷 | 保留免责声明；法务上线后审阅；客户已知内容即定稿 |
| 12 | 阿文 RTL 与参考站“不镜像”规则冲突 | 布局翻转 | 只设 `dir`；不改布局逻辑属性；三语截图 |
| 13 | Sanity 草稿 webhook 触发生产刷新 | 频繁失效/性能 | 过滤 `drafts.**`；只处理发布态 |
| 14 | Tag 漏加/少加 | 发布后页面不更新 | 统一 `sanityFetch` 包装；tag 表审查；1 小时兜底 |
| 15 | Sanity CDN 与 Next 双层缓存 | 发布后短暂旧内容 | 服务端 `useCdn: false`；以 Next 缓存为准 |
| 16 | Studio 公开可访问/被索引 | 安全/SEO | Sanity 登录 + `noindex` + robots disallow + Vercel 保护 |
| 17 | 客户误改受控合规文案 | 法务风险 | 受控字段 + 字段说明 + 预览审核；法务上线后复审 |
| 18 | 缺失翻译被英文回退 | 语言/SEO 混乱 | 不回退；隐藏语言入口；直接 404 |
| 19 | 视觉基线字体差异 | 大量假阳性 | 固定 Docker/字体；DOM 对比为主；人工复核 |
| 20 | Resend 发件域名未验证/邮件进垃圾箱 | 询盘丢失 | 提前验证 SPF/DKIM/DMARC；测试收件箱；失败告警与兜底提示 |

---

## 6. 工作量粗估与依赖顺序

### 6.1 粗估（1 人，单位：人日）

> 粗估仅覆盖“按参考站全新构建 Next.js 站点并接入 Sanity、完成逐页视觉回归”。不含客户等待、翻译审校、法务审阅、额外营销页、历史 URL/GSC 迁移。

| 阶段 | 工作 | 人日 |
|---|---|---:|
| P0 | Phase 0 记录、页面清单、参考站截图基线 | 1–2 |
| P1 | Next.js 工程、路由、布局、sitemap/robots；无 301 | 4–6 |
| P2 | 12 套模板 / 28 个内容页 1:1 移植 + 8 个交互组件 | 9–13 |
| P3 | Sanity 项目、schema、Studio、角色、类型 | 5–7 |
| P4 | HTML 抽取、图片上传、导入、计数/文本校验 | 7–10 |
| P5 | 设置 + 首页接入 | 3–4 |
| P6 | 产品域（列表 + 33 页 + 目录/筛选/相关） | 5–7 |
| P7 | 应用域（总览 + 18 页） | 3–4 |
| P8 | 关于/质量/联系/隐私/404 + 询盘 API/Resend/隐私改写 | 5–8 |
| P9 | 博客域（列表 + 9 页 + 分类/日期） | 2–3 |
| P10 | Draft Mode、Presentation、webhook、tags、ISR | 2–3 |
| P11 | SEO/性能/可访问性/全量回归/上线/回滚演练 | 5–8 |
| **合计** |  | **51–75** |

**压缩空间**：
- 若复用已完成的 Next.js 骨架（P1），可减去 4–6 人日，约 **45–71 人日**。
- 若一期只做首页 + 产品 + 应用（不做博客/隐私/询盘表单），约 **30–43 人日**。
- 若客户要求逐页 100% 像素级签字，P11 取上限；若接受 DOM + 12 个关键页截图，取下限。

### 6.2 依赖顺序

```text
P0 前提/基线
   ├─> P1 Next 骨架 ─> P2 模板移植 ─┐
   └─> P3 Schema/Studio ─> P4 导入 ─┴─> P5 设置+首页
                                          ├─> P6 产品域
                                          ├─> P7 应用域
                                          ├─> P8 其余页 + 询盘 API
                                          └─> P9 博客域
                                                   └─> P10 预览/发布
                                                            └─> P11 回归/上线
```

- **关键路径**：基线 → Next 骨架 → 模板移植 → 内容导入 → 分域接入 → 全量回归。
- P3/P4 可在 P1/P2 进行时并行，但必须在 P5 之前完成。
- P6/P7/P8/P9 可并行拆分给多人，但共用 `sanityFetch`/tag/组件规范，需先冻结接口。
- P8 的 Resend 域名验证可与 P2/P3 并行提前做，避免上线前卡住。
- P10 依赖至少一个域接入完成；P11 依赖全部域。

### 6.3 假设

- 参考站内容即定稿底稿，只做品牌替换与事实纠错；不重写、不扩写。
- 以参考站英文为母版，RU/AR 沿用现有译稿直接发布，上线后再修订。
- 不改变参考站视觉设计；不新增页面/栏目；不建 `enquiry`。
- 图片沿用参考站 43 个资源；六类应用图、社交链接后续在 CMS 替换。
- 表单改为 Serverless + Resend/SMTP，发件域名可验证；隐私政策同步改写。
- 客户 Organization 持有 Sanity 项目；团队有 Administrator；客户接受 Sanity 登录维护。
- 无历史 URL、无 301/旧链接兼容、无 GSC 历史迁移；不需要旧站回滚包，只保留上一版 Vercel 部署回滚。

---

## 7. Phase 0 决策记录（已确认）

> 决策日期：2026-12-16。以下为项目输入，不再作为待确认问题。

| 编号 | 决策 | 落地影响 |
|---|---|---|
| P0-01 | **A**：单域 + `/ru/`、`/ar/` 路径前缀 | 英文在根；不使用子域；`next-intl` 用路径前缀 |
| P0-02 | **取消**：无历史 URL，全部干净路径 | 不写 redirects、不做 301、不迁移 GSC 历史 |
| P0-03 | 公司 `Hainan Flaia Industry Co., Ltd.`；品牌 `Flaia`；公开邮箱 `@flaiafood.com`，主邮箱 `sales@flaiafood.com`；电话地址沿用参考站；`bucent@toabes.com` 不公开 | `siteSettings`、页头/页脚/联系页/JSON-LD 全站统一 |
| P0-04 | **A**：参考站文案为底稿，只替换品牌与事实纠错 | 导入以参考站为准，不重写、不扩写 |
| P0-05 | **B**：全站一个确认人（姓名/邮箱待补） | 客户侧单一签字入口；补资料后写入项目记录 |
| P0-06 | 参考站内容即定稿，产品字段照搬，保留免责声明，不单独收集产品资料 | 导入脚本按参考站抽取；免责声明进 CMS 受控字段 |
| P0-07 | **B**：现有俄/阿译稿直接发布，上线后再改 | 不设发布前审校卡点；文档级 i18n 支持后续按语种修订 |
| P0-08 | **A**：客户 Organization 持有 Sanity 项目，团队 Administrator | 项目所有权归客户；团队保留管理权限 |
| P0-09 | **B**：Serverless API + Resend/SMTP | 新增 `/api/enquiry`、邮件模板、校验/限流、隐私改写 |
| P0-10 | **A**：缺失译文隐藏入口，直接访问 404，不回退英文 | 语言切换按文档存在性隐藏；不做跨语言正文回退 |
| P0-11 | **A**：先用现有通用图上线，真实图后续在 CMS 替换 | 导入时沿用 `data-image-slot` 现有图；图片字段留空才显示占位 |
| P0-12 | **A**：Presentation + Draft Mode，不做 Visual Editing | 不引入 Stega/覆盖层/点击编辑 |
| P0-13 | **A**：社交链接保留不可点击占位，后续在 CMS 填 | `socialLinks` 允许空 URL；空值渲染占位 |
| P0-14 | **A**：本期不引入分析/Cookie | 保留隐私页“无分析/Cookie”表述；不新增同意横幅 |
| P0-15 | **B**：先上线，之后做法务审阅 | 免责声明保留；隐私页按 Serverless 表单先改事实描述 |
| P0-16 | **A**：全页 3 视口 + 断点 + DOM 对比，12 个关键页人工签字 | 自动化覆盖 85 页；客户只审 12 页 |
| P0-17 | **A**：团队控制 DNS/Vercel，保留上一版部署可回滚 | 不保留旧静态站；Vercel 回滚上一版部署 |

### 7.1 仍需补齐的执行资料（不阻塞设计，阻塞对应阶段）

| 资料 | 阻塞阶段 | 说明 |
|---|---|---|
| P0-05 确认人姓名/邮箱 | P0 收尾、P11 签字 | 全站一个确认人；需补姓名、邮箱、确认渠道 |
| 最终主域字符串 | P1、P11 | 本文示例 `www.flaiafood.com`；若不同，只改 `SITE_URL` 与邮件域名 |
| DNS/Vercel 权限 | P11 | 团队控制；需要域名/DNS 登录与 Vercel 团队邀请 |
| Sanity Organization 邀请、projectId、dataset | P3 | 客户 Organization 持有；团队 Administrator |
| Resend/SMTP 账号、API Key、已验证发件域名 | P8、P11 | 发件域名需 SPF/DKIM/DMARC；收件邮箱 `sales@flaiafood.com` |
| 12 个关键验收页名单 | P11 | 首页、产品列表、产品详情、应用详情、博客文章、联系页 × 桌面/手机 |
| 法务审阅人/时间 | 上线后 | P0-15 B；上线后复审隐私与免责声明 |
| 六类应用图、社交 URL | 上线后 | P0-11/P0-13；在 CMS 替换，不影响本次接入 |
| 产品/业务事实纠错清单 | P4 | P0-06 已定照搬参考站；如发现事实错误，走单独变更清单 |

---

## 附录 A：关键参考位置

| 位置 | 内容 |
|---|---|
| `tools/build.ps1` 第 25–43 行 | 导航顺序、页脚固定产品链接 |
| `tools/build.ps1` 第 45–99 行 | 页面类型与 head 资源映射、资源前缀、语言路径前缀 |
| `tools/build.ps1` 第 101–122 行 | 语言切换、导航链接生成 |
| `tools/build.ps1` 第 124–177 行 | Footer、Closing 生成 |
| `tools/build.ps1` 第 179–248 行 | canonical/hreflang/OG/Twitter |
| `tools/build.ps1` 第 250–318 行 | Organization/WebSite/BlogPosting/Breadcrumb JSON-LD |
| `tools/build.ps1` 第 402–443 行 | 整页外壳拼装（html/body/header/footer） |
| `tools/build.ps1` 第 446–456 行 | 404 的 `$extraPages` 与内联 `<main>` |
| `tools/build.ps1` 第 506–527 行 | sitemap/robots 生成 |
| `tools/site.config.json` 第 18–148 行 | 三语种外壳文案、语言标签 |
| `tools/pages.json` | 87 条页面元数据（locale/pageType/nav/closing/title/description/date/ogType） |
| `tools/css-src/` | 11 个 CSS 层文件；`site.css` 由脚本生成 |
| `website/index.html` 第 56–315 行 | 首页 9 个区块 |
| `website/products.html` 第 54–381 行 | 产品列表、筛选、11 张卡 |
| `website/product-gms.html` 第 55–502 行 | 产品页模板：摘要、概览、规格、应用、文档、图片、FAQ、相关 |
| `website/applications.html` 第 55–140 行 | 应用总览 6 卡 |
| `website/application-bakery.html` 第 55 行起 | 应用详情模板 |
| `website/blog.html` 第 54–119 行 | 博客列表、分类、空状态 |
| `website/blog-choosing-food-emulsifiers.html` 第 55 行起 | 博客文章模板 |
| `website/contact.html` 第 54–145 行 | 参考站联系页与 mailto 表单；新站改为 Serverless |
| `website/quality.html` 第 55–214 行 | 质量与供应 |
| `website/about.html` 第 54–127 行 | 关于我们 |
| `website/privacy.html` 第 54–81 行 | 隐私政策；新站需按 Serverless 表单改写 |
| `website/assets/site.js` 第 6–55 行 | 三语种 UI COPY |
| `website/assets/site.js` 第 93–117 行 | 产品筛选 |
| `website/assets/site.js` 第 119–180 行 | 询盘草稿/下载；新站不复用 |
| `website/assets/site.js` 第 183–195 行 | 应用图片位替换 |
| `website/assets/site.js` 第 196–212 行 | 博客分类筛选 |
| `website/assets/social-config.js` | 社交平台配置（URL 全空） |
| `review/业务资料核对重点.md` | 业务核对参考；Phase 0 已定参考站内容即定稿 |
| `review/应用图片清单.md` | 六类应用图要求与替换方式 |
| `review/语言审阅说明.md` | 三语种 29 页、73 表、阿文不整页镜像 |
| `客户审核清单.html` | 参考站待核验项记录；Phase 0 已定内容照搬，发现事实错误走单独纠错清单 |
| `README-先读我.txt` | 参考站交付说明：纯静态、表单只准备邮件草稿、社媒/应用图待补 |

---

## 附录 B：页面统计口径

- 参考站页面数量：`website/*.html` 与 `website/ru|ar/*.html` 实测 88 个；404 仅在英文；含 3 个 `enquiry`。
- 新站页面数量：85 个路由 = 84 个内容页（28 × 3）+ 1 个 404；`enquiry` 不建路由。
- 词数：解析 `<main>` 内文本节点，按空白分词；包含产品页移动/桌面两套侧栏，因此产品页词数偏高。
- 表格：统计 `<table>` 数量；每语种 73 = 产品 66 + 应用详情 6 + 质量 1。
- `pages.json`：87 条 = 29 × 3；`enquiry.html` 在其中但 `nav=none`、`closing=false`，且被排除在 sitemap 外。
- 参考站 `sitemap.xml`：84 条 = 87 − 3 个 `enquiry`；新站 `sitemap.ts` 也是 84 条。
- 资源：43 个 = 34 `.webp` + 1 `.jpg` + 1 `.png` + 5 `.js` + 2 `.css`。
