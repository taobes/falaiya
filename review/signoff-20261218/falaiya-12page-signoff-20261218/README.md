# Flaia 12 页验收截图包（2026-12-18）

本包是 **Flaia 新站的验收截图**，不是参考站替换图。108 张全页截图全部来自当前生产构建的实际渲染结果，可离线打开、无需服务器。

- 构建：`next build` + `next start`（生产模式，端口 3100）
- 采集：Chromium（Playwright），设备像素比 1，禁用动画/过渡，图片强制 eager 并滚动触发加载，等待字体就绪
- 生成时间：2026-12-18T00:48Z（Asia/Shanghai 08:48）
- 截图总数：108 = 12 页 × 3 语种（en / ru / ar）× 3 视口（1440×900 / 834×1112 / 390×844）
- 原图体积：约 57 MB（PNG 全页），缩略图约 8.2 MB（JPEG，宽 520）

## 目录结构

```
falaiya-12page-signoff-20261218/
├── index.html                  # 离线画廊：按页面分组，三语 × 三视口，点缩略图看原图
├── signoff-checklist.csv       # 36 行签字表（12 页 × 3 语种）
├── README.md                   # 本文件
├── shots.json                  # 每张图的状态码、URL、页面高、体积、语言属性等元数据
├── shots/                      # 108 张 PNG 原图，命名 {locale}-{no}-{key}-{viewport}-{w}x{h}.png
└── thumbs/                     # 108 张 JPEG 缩略图，供 index.html 快速浏览
```

## 覆盖矩阵（12 页固定）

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

阿语页面为 RTL（`<html dir="rtl">`），截图中已体现；俄/阿均使用对应语种路由，未回退英文。

## 关于「复用 tests/visual/inner 基线截图」

按要求先做了复用核查，结论是**无法复用**，因此 108 张全部用同一构建重拍，理由如下：

1. `web/tests/visual/inner/` 只有 `diffs/`（295 张差异蒙版）、`results.json`、`summary.md`，**没有保存全页原图**——比较脚本只落盘 diff 蒙版，原图在内存里用后即弃。
2. `web/tests/visual/baseline/` 只有首页（`/`）的 15 张截图（en/ru/ar × 5 个视口），其余 27 页没有全页图；且平板视口为 **768×1024**，与本轮要求的 **834×1112** 不同。
3. 基线的附加断点（999/1001/1179/1181）也不在本轮 12×3×3 范围内，混用会造成同一包内参数不一致、无法横向对照。

重拍成本很低（同一构建、约 3 分钟），换来的是 108 张参数完全一致、时间戳一致的可对照验收图；不涉及任何代码修改。

## 已知差异（均已确认，不阻塞签字）

| 项 | 现象 | 说明 |
|---|---|---|
| 像素差 | 9 个页面存在 2–9 px 差异：`home` 2px、`about` 9px、`quality` 6–7px（三语一致） | 来自字体栅格化与图片解码的浏览器差异，替换 Logo 前后完全一致，不是布局回退 |
| `alt` 品牌 | 840 处 `alt` 差异 | 参考站归一化后为 `Flaia`；新站按 D19 使用 `FALAIYA`（用户提供的 Logo 图内实际文字），属已知品牌不一致项 |
| CMS 图片属性 | `src` 1530 处、`width`/`height` 1095 处与参考站不同 | 图片改由 Sanity CDN 输出，尺寸取自 CMS 元数据；文件路径与渲染尺寸均正确，无缺图 |
| 404 | `/__missing__`、`/ru/__missing__`、`/ar/__missing__` 返回 **HTTP 404** | 预期行为：真实 404 状态码 + 按语言本地化的 404 页面（截图可见） |
| 尾斜杠 | `/ru/`、`/ar/` 返回 308 → `/ru`、`/ar` | 预期行为：干净路径 canonical，D01/D02 要求 |

本包截图只作为**新站视觉验收依据**；品牌图形（FALAIYA 字样保留在 Logo 内）与页面文案（Flaia）的不一致已按 D19 记录在案，不在本包修复范围。

## 使用方式

1. 解压后用浏览器打开 `index.html`（纯静态，无外链、无字体/脚本依赖，可离线）。
2. 按编号 01–12 逐页查看；每行一个语种，每列一个视口；点击缩略图在新标签打开原图（PNG 全页）。
3. 每张图下方标注：HTTP 状态、视口尺寸、页面实际高度、文件体积与文件名，便于与 `shots.json` 对应。
4. 用 `signoff-checklist.csv` 逐行签字：列含 `page_no`、`page`、`language`、`desktop_screenshot`、`tablet_screenshot`、`mobile_screenshot`、`reviewer_signoff`、`date`、`notes`，共 36 行（12 页 × 3 语种）。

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

截图脚本（本轮临时脚本，未提交到仓库）以 `PREVIEW_BASE=http://127.0.0.1:3100` 对 12 页 × 3 语种 × 3 视口逐张全页截图，并生成画廊、CSV 与缩略图。

## 本次校验结果

| 校验项 | 结果 |
|---|---|
| 截图数量 | 108 / 108 |
| HTTP 状态 | 99 张 200 + 9 张 404（仅 404 页，预期） |
| 图片加载失败 | 0（`naturalWidth === 0` 的图片 0 张） |
| 请求失败 / 页面 JS 错误 | 0 / 0 |
| 语言属性 | 108 张 `<html lang>` 与目标语种一致；阿语 36 张 `dir="rtl"` |
| 缺图 / 空白块 | 无（Sanity CDN 图片全部加载成功） |

## 边界说明

- 未使用任何 Sanity token；截图只读取公开可访问的页面与图片。
- 未修改业务代码，未提交、未合并、未 push（分支仍为 `feat/sanity-renderer-v24`，工作区无改动）。
- 本包不含分析脚本、Cookie 或任何个人信息。
