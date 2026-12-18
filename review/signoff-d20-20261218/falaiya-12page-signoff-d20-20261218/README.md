# Flaia 12 页验收截图包（D20 页头版 · 2026-12-18）

本包是 **Flaia 新站的验收截图**，从 `feat/language-switcher-pill` 分支（D20 定稿）**重新构建后截图**，未复用任何 D20 之前的旧素材。108 张全页截图均可在离线环境直接打开。

- 构建：`npm ci` + `next build` + `next start`（生产模式，端口 3100）
- 采集：Chromium（Playwright），设备像素比 1，禁用动画/过渡，图片强制 eager 并滚动触发加载，等待字体就绪
- 覆盖：12 页 × 3 语种（en / ru / ar）× 3 视口（1440×900 / 834×1112 / 390×844）= **108 张**
- 原图体积：约 57 MB（PNG 全页），缩略图约 8 MB（JPEG，宽 520）
- 页头状态：**D20 胶囊语言切换器**（本包全部截图均为最终形态）

## D20 页头差异：已确认设计，不是缺陷

本包页头与「参考站 1:1」存在差异，这是 **D20**（D10 的已确认例外）：

- 桌面（≥1024）：`🌐 + 当前语言英文名 + ▾`（English / Русский / العربية）
- 平板与手机（<1024）：`🌐 + 短码 + ▾`（EN / RU / AR）
- 胶囊按钮：1px 边框、浅背景、圆角、**44px 点击区**、逻辑结束侧 **12px 安全边距**，内联 SVG 地球图标（非 emoji）
- 阿语 RTL：分隔线、安全边距、下拉菜单锚点全部镜像

验收时 **不要**把上述页头差异计为回归缺陷；视觉回归中页头区域的像素差同样按预期差异处理。本包每张缩略图下方已标注该视口的语言标签形态、点击区高度与右侧留白实测值。

## 目录结构

```
falaiya-12page-signoff-d20-20261218/
├── index.html                  # 离线画廊：按页面分组，三语 × 三视口，点缩略图看原图
├── signoff-checklist.csv       # 36 行签字表（12 页 × 3 语种）
├── README.md                   # 本文件
├── shots.json                  # 每张图的状态码、URL、页面高、页头几何、体积等元数据
├── shots/                      # 108 张 PNG 原图，命名 {locale}-{no}-{key}-{viewport}-{w}x{h}.png
└── thumbs/                     # 108 张 JPEG 缩略图，供 index.html 快速浏览
```

## 覆盖矩阵（12 页固定，与上版一致）

| # | 页面 | 路由 |
|---|---|---|
| 1 | Home | `/`、`/ru`、`/ar` |
| 2 | About | `/about` |
| 3 | Products | `/products` |
| 4 | Product — GMS | `/products/gms` |
| 5 | Applications | `/applications` |
| 6 | Application — Bakery | `/applications/bakery` |
| 7 | Quality | `/quality` |
| 8 | Blog | `/blog` |
| 9 | Blog — Choosing food emulsifiers | `/blog/choosing-food-emulsifiers` |
| 10 | Contact | `/contact` |
| 11 | Privacy | `/privacy` |
| 12 | 404 | `/__missing__`（三语各一张本地化 404） |

阿语页面为 RTL（`<html dir="rtl">`）；俄/阿均使用对应语种路由，不回退英文。

## 本次校验结果

| 校验项 | 结果 |
|---|---|
| 截图数量 | 108 / 108 |
| HTTP 状态 | 99 张 200 + 9 张 404（仅 404 页，预期） |
| 页头几何 | **108 / 108 通过**：点击区 44px、右侧留白恒为 12px、无裁切、页头无横向溢出、导航单行 |
| 下拉菜单 | 18 / 18 检查通过（每个语种 × 视口各一次）：3 个语言项，菜单未越出视口 |
| 语言标签 | ≥1024 显示全名（English / Русский / العربية）；<1024 显示短码（EN / RU / AR） |
| 语言与方向 | 108 张 `<html lang>` 与目标语种一致；阿语 36 张 `dir="rtl"` |
| 图片加载 | 0 张失败；0 个请求错误；0 个页面 JS 错误 |

## 其他已知差异（不阻塞签字）

| 项 | 现象 | 说明 |
|---|---|---|
| 像素差 | 9 个页面 2–9 px（`home` 2px、`about` 9px、`quality` 6–7px，三语一致） | 字体栅格化与图片解码差异，D20 前后完全一致 |
| `alt` 品牌 | 840 处 `alt` 差异 | 参考站归一化后为 `Flaia`；新站按 D19 使用 `FALAIYA`（Logo 图内文字） |
| CMS 图片属性 | `src` 1530 处、`width`/`height` 1095 处与参考站不同 | 图片由 Sanity CDN 输出，尺寸取自 CMS 元数据，无缺图 |
| 404 | `/__missing__` 系列返回 HTTP 404 | 预期：真实 404 状态码 + 按语言本地化页面 |
| 尾斜杠 | `/ru/`、`/ar/` 返回 308 → `/ru`、`/ar` | 预期：干净路径 canonical（D01/D02） |

## 使用方式

1. 解压后用浏览器打开 `index.html`（纯静态，无外链、无脚本依赖，可离线）。
2. 按编号 01–12 逐页查看；每行一个语种，每列一个视口；点击缩略图打开 PNG 原图。
3. 用 `signoff-checklist.csv` 逐行签字：`page_no`、`page`、`language`、`desktop/tablet/mobile_screenshot`、`reviewer_signoff`、`date`、`notes`，共 36 行。

## 复现命令

```bash
cd web
npm ci
NODE_OPTIONS=--use-env-proxy \
SANITY_PROJECT_ID=r6l7lo43 SANITY_DATASET=production \
NEXT_PUBLIC_SANITY_PROJECT_ID=r6l7lo43 NEXT_PUBLIC_SANITY_DATASET=production \
NEXT_PUBLIC_SITE_URL=https://www.flaiafood.com \
npm run build
PORT=3100 npm run start
```

截图脚本以 `PREVIEW_BASE=http://127.0.0.1:3100` 对 12 页 × 3 语种 × 3 视口逐张全页截图，并同时采集页头几何（点击区高度、右侧留白、裁切/溢出、导航行数）与下拉菜单边界。

## 边界说明

- 未使用任何 Sanity token；截图只读取公开可访问的页面与图片。
- 未修改业务代码（该分支的 D20 代码已在上一次提交中定稿），未提交新代码、未 push、未合并。
- 本包不含分析脚本、Cookie 或任何个人信息。
