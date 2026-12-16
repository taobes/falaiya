# Phase 1 工程基座报告

**项目**：Flaia 官网（全新构建）
**阶段**：Phase 1 — 工程基座 / 首页样板 / 视觉基线
**日期**：2026-12-16
**参考底稿**：`taobes/falaiya` 的 `website/`、`tools/`（只读，未修改）

---

## 1. 结论

- 新应用放在仓库的 **`web/`** 目录；`website/` 参考站保持原样，未改动任何文件。Vercel 的 Root Directory 应设置为 `web`。
- Next.js App Router + TypeScript + Tailwind 已初始化；`site.css` 以字节级一致的方式接入（1,509 行，sha256 与参考站一致）。
- 页头、页脚、导航、语言切换、移动菜单、回顶按钮已组件化；`site.js` 与 `banner-carousel.js` 的全局交互已改为组件内逻辑。
- 英文主站位于根路径 `/`，`/ru`、`/ar` 保持前缀；阿语 `dir="rtl"` 跑通。
- `/en`、`/en/*` 以 **301** 永久跳转到对应根路径，`/en/` 同样直接 301 到 `/`；不再把 `/en` 作为 canonical。
- 英文 canonical、hreflang 的 `en` 与 `x-default` 都指向根路径 `/`；`/ru`、`/ar` 各自 canonical 指向本路径。
- 首页样板页完成。参考站（品牌替换版）vs 新站，**3 语种 × 5 个视口，共 15 组对比：像素差异 0、页面高度一致、DOM 结构差异 0**。
- `npm run build` 通过；`/`、`/ru`、`/ar` 均为预渲染静态页面。

---

## 2. 目录与运行方式

### 2.1 新应用目录

```text
/workspace/falaiya-tx3umhdh/
  website/        # 参考站，未修改
  tools/          # 参考站内容配置，未修改
  web/            # 新应用（本阶段交付）
```

### 2.2 环境

| 项目 | 版本 |
|---|---|
| Node.js | 22.23.4 |
| npm | 10.9.9 |
| next | 16.5.1 |
| react / react-dom | 19.3.1 |
| typescript | 5.9.3 |
| tailwindcss | 4.3.5（只加载 theme + utilities，不加载 preflight） |
| next-intl | 4.17.3 |

### 2.3 安装与启动

```bash
cd web
npm install

# 开发
npm run dev
# http://localhost:3000/ 直接渲染英文首页

# 生产构建与启动
npm run build
npm run start

# 从参考站重新生成 messages 与首页内容
npm run content:build

# 视觉基线（需先在 3100 端口启动生产服务）
PORT=3100 npm run start
npm run test:visual
# 如本机未安装 Playwright 浏览器，可复用系统 Chrome：
CHROME_PATH=/opt/google/chrome/chrome npm run test:visual
```

**Vercel 配置**：Root Directory 选 `web`，Node.js 选 22.x；正式域名通过环境变量 `NEXT_PUBLIC_SITE_URL` 注入（未设置时回退到 `https://www.flaiafood.com`），该变量只影响 canonical、hreflang 与 OG 的绝对地址。

### 2.4 路由行为

| 请求 | 结果 |
|---|---|
| `/` | `200`，英文首页 |
| `/ru`、`/ar` | `200`，对应语种首页 |
| `/en`、`/en/` | `301` → `/` |
| `/en/about`、`/en/about?x=1`、`/en/about/` | `301` → `/about`、`/about?x=1`、`/about` |
| `/ru/`、`/ar/` | `308` → 去尾斜杠（与 Next 默认行为一致） |
| `/about` 等未建页面 | `404`（本阶段只交付首页） |
| `/sitemap.xml` | 3 条 URL：`/`、`/ru`、`/ar`，含三语 hreflang |

`middleware.ts` 先处理 `/en` 前缀的 301，再交给 next-intl；`next.config.ts` 设置 `skipTrailingSlashRedirect: true`，由 middleware 统一处理尾斜杠，避免 `/en/` 先被 Next 以 308 跳到 `/en`。没有旧站 301、没有 `.html` 后缀。`localeDetection: false`，不根据浏览器语言自动跳转。

---

## 3. 本阶段改动说明

### 3.1 样式

- `styles/site.css`：参考站 `website/assets/site.css` 的字节级副本，1,509 行，未改一行。
  - sha256：`07de5ffebaf9928bada0b93a619fa1b114623e35ff75a30180352ea774440729`
- `styles/tailwind.css`：只导入 `tailwindcss/theme.css` 与 `tailwindcss/utilities.css`，**没有导入 `preflight.css`**，也没有 `@import "tailwindcss"`。构建产物中未出现 preflight 的 `dialog`、`::backdrop`、`[type=button]` 等重置规则；唯一的 `box-sizing:border-box` 来自 `site.css` 自身。
- `styles/site-applications.css`：原样复制备用，本阶段首页未引用。
- `styles/url-compat.css`：新增的兼容层。参考 CSS 有两处按旧 `.html` 地址匹配的选择器，改写成干净路径后会失效，这里用等价选择器补齐：
  - `.home-technical a.button[href="quality.html"]` → `[href$="/quality"]`
  - `a.button[href^="contact.html"]` → `[href*="/contact"]`
  - `site.css` 本身没有改动。

### 3.2 应用结构

```text
web/
  app/[locale]/
    layout.tsx          # html lang/dir、body class、Header/ClosingBand/Footer/TopButton
    page.tsx            # 首页、metadata、canonical/hreflang/OG/Twitter
  app/sitemap.ts        # /sitemap.xml，三语首页 URL 与 hreflang
  components/
    layout/Header.tsx
    layout/MobileMenu.tsx
    layout/LanguageSwitch.tsx
    layout/Footer.tsx   # 含 ClosingBand、SocialLinks
    layout/TopButton.tsx
    home/HomeCarousel.tsx
  content/home/         # 三语首页正文（由参考站 <main> 生成）
  messages/             # 三语 UI 文案
  i18n/{routing,request}.ts
  lib/nav.ts
  middleware.ts
  styles/
  scripts/build-reference-content.mjs
  scripts/visual/compare.mjs
  tests/visual/baseline/
```

### 3.3 组件化与交互迁移

| 参考站来源 | 新实现 | 说明 |
|---|---|---|
| `index.html` 的 skip / utility / header / nav / quote / language | `Header`、`MobileMenu`、`LanguageSwitch` | 语义与 class 保持一致；`aria-current` 按当前路径计算 |
| `index.html` 的 closing / footer | `ClosingBand`、`Footer` | 四列页脚、电话、地址、社交占位、版权、隐私链接 |
| `site.js` 移动菜单 | `MobileMenu` | 打开/关闭、`aria-expanded`、Esc 关闭并回焦、命中桌面断点自动关闭、路由变化自动关闭 |
| `site.js` 回顶按钮 | `TopButton` | 滚动超过 500px 显示；尊重 `prefers-reduced-motion` |
| `banner-carousel.js` | `HomeCarousel` | 7 秒轮播、前后切换、圆点、暂停/播放、计数与状态文案、悬停/聚焦暂停、左右方向键（RTL 反向）、减少动态效果时暂停、页面隐藏暂停 |
| `social-links.js` | `Footer` 内 `SocialLinks` | 5 个不可点击占位（LinkedIn/Facebook/YouTube/WhatsApp/Telegram），保留 `is-pending` 与 title |
| `site.js` 产品/博客筛选、mailto 表单 | 未迁移 | 对应页面不在本阶段范围；后续做列表页/表单时再实现 |

### 3.4 三语与品牌

- `next-intl` 路由：`en`（默认）、`ru`、`ar`；`localePrefix: 'as-needed'`，英文在根路径。
- `/en`、`/en/*` 由 `middleware.ts` 以 301 跳到根路径；`/en/` 也直接 301 到 `/`，不会先出现 308。
- `<html lang>` 按语种输出；阿语额外输出 `dir="rtl"`。俄语/阿语保留参考站的 `client-preview localized-parity` body class，阿语只设置方向、不做布局镜像。
- 语言切换只替换路径首段，保留剩余路径；从 `/ru`、`/ar` 切回英文时指向 `/`，不翻译 slug。
- 品牌与联系信息已统一：`Flaia`、`Hainan Flaia Industry Co., Ltd.`、`sales@flaiafood.com`；`bucent@toabes.com` 未进入代码或内容。
- 参考站 `FALAIYA` 文案在生成阶段替换为 `Flaia`；仅资源文件名 `falaiya-logo.webp` 保留原命名。
- **品牌资产缺口（阻塞项）**：仓库里没有 Flaia 的 Logo/图标文件，因此页头、页脚的 `falaiya-logo.webp` 和 `favicon.png` 仍是参考站的「法莱雅 FALAIYA」图形，图片内的旧品牌文字无法通过字符串替换去掉。需要客户提供 Flaia 的 SVG/PNG 横版 Logo 与 favicon 后替换，并同步改名资源；替换前不应上线。

### 3.5 首页实现方式（阶段性取舍）

本阶段首页正文由 `scripts/build-reference-content.mjs` 从参考站 `<main id="main">` 抽取，做两件事后写入 `content/home/{en,ru,ar}.html`：

1. 品牌/邮箱/公司名替换；
2. 把 `.html` 链接改写为干净路径：英文为 `/about`、`/products/...`，俄文/阿文为 `/ru/...`、`/ar/...`；资源改为 `/assets/...`。

页面用 `dangerouslySetInnerHTML` 渲染这段正文，以保证 Phase 1 的像素还原；壳层（Header/Footer 等）已经是 React 组件。后续阶段会把首页正文拆成类型化 section 组件并接入 Sanity，这一段临时实现会被替换，不属于最终架构。

---

## 4. 视觉对比报告

### 4.1 方法

- 参考站复制到临时目录，先做同样的品牌替换（`FLAIA`→`Flaia`、邮箱/域名替换），避免把品牌改名误判成实现差异；参考站原始文件未动。
- Chromium（Playwright）+ `prefers-reduced-motion: reduce`，让轮播停在第一屏；图片强制 eager 并预滚动触发加载；禁用 CSS 动画/过渡/光标；整页截图。
- 像素对比：`pixelmatch`，阈值 `0.1`，关闭抗锯齿忽略；记录差异像素数与差异图。
- DOM 对比：对比 `body` 的标签、class（排序后）、id、role、aria-*、src 文件名、规范化后的 href、直接文本；忽略 `script/style/noscript` 与 Next 注入的空隐藏节点。
- 视口：桌面 1440×900、平板 768×1024、手机 390×844，以及各语种导航断点两侧：
  - EN：999 / 1001
  - RU / AR：1179 / 1181

### 4.2 结果

| 语种 | 视口 | 参考高度 | 新站高度 | 像素差异 | 差异率 | DOM 差异 |
|---|---|---:|---:|---:|---:|---:|
| en | 1440×900 | 5364 | 5364 | 0 | 0.000% | 0 |
| en | 768×1024 | 6500 | 6500 | 0 | 0.000% | 0 |
| en | 390×844 | 9815 | 9815 | 0 | 0.000% | 0 |
| en | 999×900 | 5591 | 5591 | 0 | 0.000% | 0 |
| en | 1001×900 | 5175 | 5175 | 0 | 0.000% | 0 |
| ru | 1440×900 | 5408 | 5408 | 0 | 0.000% | 0 |
| ru | 768×1024 | 6801 | 6801 | 0 | 0.000% | 0 |
| ru | 390×844 | 10063 | 10063 | 0 | 0.000% | 0 |
| ru | 1179×900 | 5306 | 5306 | 0 | 0.000% | 0 |
| ru | 1181×900 | 5314 | 5314 | 0 | 0.000% | 0 |
| ar | 1440×900 | 5358 | 5358 | 0 | 0.000% | 0 |
| ar | 768×1024 | 6314 | 6314 | 0 | 0.000% | 0 |
| ar | 390×844 | 9489 | 9489 | 0 | 0.000% | 0 |
| ar | 1179×900 | 5232 | 5232 | 0 | 0.000% | 0 |
| ar | 1181×900 | 5239 | 5239 | 0 | 0.000% | 0 |

**15/15 组整页截图完全一致，DOM 结构完全一致。** 阿语 RTL 与参考站一致，说明 `dir="rtl"` + 参考 CSS 的 RTL 覆盖已正确生效。

产物目录：`tests/visual/baseline/`

- `summary.md`：上表
- `results.json`：完整结果（含每组高度、差异像素、DOM diff、404 记录）
- `ref-*.jpg` / `new-*.jpg`：参考站与新站整页截图
- `diff-*.png`：差异图（本次均为空白）

### 4.3 对比中修掉的问题

首轮对比发现 13,923 像素差异，定位为首页两处按钮：

1. 深绿技术区的 “Quality & Supply” 幽灵按钮，参考 CSS 依赖 `href="quality.html"` 选择器；
2. “Request Documents” 按钮，参考 CSS 依赖 `href^="contact.html"` 选择器。

干净路径改写后选择器失配，按钮从透明/焦糖色变成默认深绿。新增 `styles/url-compat.css` 后用等价选择器补齐，差异归零；`site.css` 保持原样。

切换到英文根路径后重跑基线，又发现首页导航的 `aria-current="page"` 丢失：`usePathname()` 在英文根页面内部返回 `/en`，与导航 href `/` 不相等。已改为先剥离语言前缀再判断当前栏目，基线恢复零差异。

另外把 `localeHref` 的空路径处理修正为 `''`（此前会生成 `/ru/` 尾斜杠），并将语言切换的剩余路径去掉尾斜杠，避免 RU/AR 之间切换产生多余的 308 跳转。

---

## 5. 验证清单

- [x] `npm run build` 通过，TypeScript 无报错
- [x] `/` 返回 200 并渲染英文首页；`/ru`、`/ar` 返回 200
- [x] `/en`、`/en/` 均 301 → `/`；`/en/about`、`/en/about?x=1`、`/en/about/` 均 301 → `/about`（保留查询串）
- [x] 英文 canonical、hreflang `en`、`x-default` 均指向 `/`；RU/AR canonical 指向 `/ru`、`/ar`
- [x] `sitemap.xml` 输出 `/`、`/ru`、`/ar` 三条 URL 与三语 hreflang
- [x] `html lang` 正确；阿语 `dir="rtl"`
- [x] 语言切换链接：EN → `/ru`、`/ar`；RU → `/`、`/ar`；AR → `/`、`/ru`
- [x] 移动菜单：点击展开、`aria-expanded` 同步、Esc 关闭
- [x] 轮播：`1 / 5` 初始、下一张 `2 / 5`、圆点跳转 `3 / 5`、暂停按钮 label 正确
- [x] 回顶按钮：滚动后显示，点击回到顶部
- [x] 站内链接无 `.html` 后缀，英文导航链接无 `/en` 前缀
- [x] 页面无 `FALAIYA` 可见文案；无 `bucent@toabes.com`
- [ ] 品牌 Logo / favicon 替换为 Flaia（缺少设计资产，当前仍为参考站图形）
- [x] Tailwind 构建产物无 preflight 重置
- [x] 视觉基线 15/15 像素与 DOM 零差异

---

## 6. 与《Sanity 接入方案》的差异与已知限制

1. **英文根路径已定稿**：`localePrefix: 'as-needed'`，`/` 直接渲染英文；`/en` 与 `/en/*` 以 301 收敛到根路径。`localeDetection: false`，不自动按浏览器语言跳转。
2. **首页正文仍是参考站 HTML**：这是本阶段为像素还原做的临时实现；壳层已组件化。后续阶段会替换为类型化 section + Sanity 数据。
3. **未建页面返回 404**：`/about`、`/products`、`/ru/about` 等 18 个路由尚未实现。桌面端 Next 会对导航链接做预取，因此控制台会出现 6 条 `_rsc` 404（每语种 6 条，共 18 条），属于预期；页面本身没有资源 404。
4. **未接入 Sanity / Studio / 询盘 API**：属于后续阶段；本阶段没有表单、没有 Studio、没有 revalidate。
5. **Logo 与 favicon 仍是参考站品牌**：缺少 Flaia 设计资产，属于上线前阻塞项，需要客户提供文件后替换；本次视觉对比两边使用同一 Logo，因此这部分差异不会被基线暴露。
6. **未做 Lighthouse 与跨浏览器实测**：本阶段验收以构建、路由、交互与视觉基线为准；性能/可访问性指标在页面全部迁移后统一测。
7. **sitemap 仅含已实现页面**：目前只有三语首页 3 条 URL，后续每完成一个模板再补对应路由。

---

## 7. 下一阶段建议

1. 用 React 组件替换首页 raw HTML，按 `components/home/*` 拆分 section，同时保持视觉基线零差异。
2. 建产品/应用/博客列表与详情模板，补全 18 个 404 路由。
3. 接入 Sanity schema、Studio 与 Presentation/Draft Mode。
4. 实现询盘 Serverless API + Resend/SMTP，替换参考站 mailto。
5. 全站迁移完成后跑 Lighthouse、跨浏览器与完整视觉回归。
