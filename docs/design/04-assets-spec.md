# 04 · 图片、OG、favicon 规格

- 目的：固定图片资产的技术规格与验收方法，覆盖 D19（品牌图形待提供）与 D08（通用图先上线）。
- 现状基线：`website/assets/` 共 36 个图片文件，约 3.4 MB；以下尺寸与体积为实测值。

---

## 1. 现有资产基线（实测）

| 资产组 | 文件 | 尺寸 | 体积 | 用途 | 判断 |
|---|---|---:|---:|---|---|
| 品牌 Logo | `falaiya-logo.webp` | 360×120（3:1） | 10.7 KB | 页头 170×58、页脚 130×44、schema logo | **最终不得沿用**（D19）；显示框 2.93:1，`contain` 下会有轻微留边 |
| favicon | `favicon.png` | 180×60（3:1） | 8.3 KB | 浏览器标签 | **不合格**：非正方形，标签页会留白/裁切；待 D19 |
| OG | `og-banner.jpg` | 1200×406（2.96:1） | 72.0 KB | 87 个页面共用（404 除外） | 比例非常规；建议 1200×630；见 §4 |
| 首页横幅 | `banner-food-applications.webp` | 1920×650 | 90.8 KB | 轮播 1 | 尺寸可用；需品牌化替换 |
| 首页横幅 | `banner-research.webp` | 1920×650 | 45.3 KB | 轮播 2 | 同上 |
| 首页横幅 | `banner-quality.webp` | 1920×650 | 73.7 KB | 轮播 3 | 同上 |
| 首页横幅 | `banner-ingredient-display.webp` | 1920×650 | 88.5 KB | 轮播 4 | 同上 |
| 首页横幅 | `banner-pilot-processing.webp` | 1920×650 | 66.1 KB | 轮播 5 | 同上 |
| 公司/实验室 | `analytical-laboratory.webp` | 800×533（3:2） | 46.2 KB | 首页公司区、关于、质量 | 分辨率偏低，2x 屏偏软 |
| 公司/实验室 | `ingredient-evaluation.webp` | 600×378 | 25.8 KB | 首页叠图 | 分辨率低，仅适合小图 |
| 公司/实验室 | `laboratory.webp` | 800×533 | 71.4 KB | 关于、质量 | 可用 |
| 公司/实验室 | `production.webp` | 800×571 | 81.6 KB | 首页/应用/质量 | 可用 |
| 产品图·实拍 | `gms.webp` | 1200×675 | 31.7 KB | 首页、GMS 详情 | 可用；宽高比 16:9，卡片按 4:3 contain 会留边 |
| 产品图·实拍 | `pgpr.webp` | 600×378 | 10.4 KB | 首页、详情 | 偏低 |
| 产品图·实拍 | `csl.webp` | 1200×674 | 9.6 KB | 详情 | 体积异常低，检查压缩伪影 |
| 产品图·实拍 | `lecithin-catalogue.webp` | 1200×779 | 15.5 KB | 详情 | 可用 |
| 产品图·示意 | `sugar-esters-illustration.webp` | 1200×800 | 58.6 KB | 首页/详情 | 示意图，需明确标注 |
| 产品图·目录 | `datem-catalogue*.webp` | 600×378 | 6.0–40.3 KB | 详情 | 分辨率低；需免责说明条 |
| 产品图·目录 | `ssl-catalogue*.webp` | 600×378 | 4.9–12.3 KB | 详情 | 同上；体积过低 |
| 产品图·目录 | `citrem-catalogue*.webp` | 600×378 | 5.3–16.8 KB | 详情 | 同上 |
| 产品图·目录 | `gml-catalogue*.webp` | 600×378 | 8.2–33.4 KB | 详情 | 同上 |
| 产品图·目录 | `pgms-catalogue*.webp` | 600×378 | 4.3–6.8 KB | 详情 | 同上 |
| 产品图·目录 | `pge-catalogue*.webp` | 600×378 | 5.1–23.9 KB | 详情 | 同上 |
| 应用场景 | `bakery-evaluation.webp` | 600×378 | 29.8 KB | 应用总览/详情通用图 | 与卡片比例不一致；待真实图 |
| 应用场景 | 复用横幅/工厂图 | 1920×650 / 1200×800 / 800×571 | — | 5 个应用场景 | 比例混杂，卡片裁切不一致；待真实图 |

### 1.1 基线缺陷汇总

| 编号 | 问题 | 影响 | 级别 |
|---|---|---|---|
| A-01 | 内容图 219 处缺 `width`/`height`（横幅除外） | CLS 风险；慢网下卡片跳动 | P1 |
| A-02 | 产品图混用 16:9、1.587:1、3:2，统一按 4:3 contain | 卡片内留边不一致，视觉参差 | P2 |
| A-03 | 目录图 600×378、部分仅 4–6 KB | 2x 屏模糊/压缩伪影 | P2 |
| A-04 | favicon 180×60 非正方形 | 标签页显示异常 | P1 |
| A-05 | 全站共用一张 1200×406 OG | 分享卡片比例非常规、产品/文章无差异化 | P2 |
| A-06 | Logo 显示框 170×58（2.93:1）与 3:1 原图不一致 | `object-fit:contain` 下无拉伸，但上下各留约 0.7px 空白，视觉略偏小 | P3 |
| A-07 | 应用场景图复用横幅/工厂图，比例混杂 | 6 卡视觉不统一 | P2（D08 待替换） |

---

## 2. 图片规格（新资产 / 替换资产）

### 2.1 通用要求

- 色彩：sRGB；不得带 CMYK 配置文件。
- 格式：照片优先 WebP（质量 80–85），兼容兜底 JPG；图形/图标优先 SVG。
- 禁止：水印、无关品牌、叠加文字、明显 AI 失真、拼贴边框。
- 命名：小写英文 + 连字符，语义化；产品图 `product-{family}-{view}.webp`；应用图 `application-{category}.webp`；不覆盖旧文件时加版本后缀 `-v2`。
- alt：按语种本地化；描述「看到什么」，不写「图片」；示意图/目录参考图必须在 alt 中标注；装饰图 `alt=""`。
- 首屏：仅首张横幅 `fetchpriority="high"`、不 lazy；其余 `loading="lazy"`，但需有尺寸占位。

### 2.2 分组规格

| 用途 | 建议原图 | 宽高比 | 体积上限 | 裁切/安全区 | 备注 |
|---|---|---:|---:|---|---|
| 首页横幅 | 2400×812（最低 1920×650） | 2.96:1 | ≤180 KB | 左侧 45% 放文案，主体偏右；上下各留 8% | 遮罩从左深到右浅，左侧不要放关键细节 |
| 公司/实验室 | 1600×1067 | 3:2 | ≤200 KB | 主体居中，四周 5% 留白 | 2x 屏清晰 |
| 首页叠图 | 1200×900 | 4:3 | ≤120 KB | 主体居中 | 小图展示，避免细字 |
| 产品图·实拍 | 1200×900 | 4:3 | ≤120 KB | 产品居中，占画面 70–80% | 深底 `#151b16` 上 contain，需留边 |
| 产品图·目录参考 | 1200×900 | 4:3 | ≤120 KB | 同上 | 必须配「Catalogue reference · Grade appearance varies」说明条 |
| 产品图·示意 | 1200×900 | 4:3 | ≤120 KB | 图形居中 | 必须标注「Illustration / 示意图」 |
| 应用场景 | 1600×1000 | 16:10 | ≤200 KB | 主体居中，四周 5% | 6 类统一；总览与详情共用同一张 |
| 质量/生产 | 1600×1067 | 3:2 | ≤200 KB | 设备主体完整 | 不暗示未核实归属（D07） |
| 博客配图 | 1600×900 | 16:9 | ≤150 KB | 主体居中 | 无图时不放空框 |
| OG | 1200×630 | 1.91:1 | ≤300 KB | 四边 60px 安全区 | 见 §4 |
| Logo | SVG + PNG @1x/@2x | 按最终图形 | ≤40 KB | 见 05 | 见 05 |
| favicon | 见 §5 | 1:1 | 见 §5 | 见 §5 | 见 §5 |

### 2.3 响应式图片

- 列表/卡片图使用 `srcset` 提供 480w / 960w / 1440w 三档；`sizes` 与栅格一致。
- 所有图片声明 `width`/`height` 或 `aspect-ratio`，避免 CLS。
- 不因 `srcset` 改变 4:3 / 16:10 的渲染比例。

---

## 3. 图片来源与文案一致性（D07/D08）

| 来源 | 标注要求 | 页面表现 |
|---|---|---|
| 客户实拍 | 无需免责；alt 描述实物 | 可作为主图 |
| 供应商目录参考图 | 图片下方/角标注明「Catalogue reference · Grade appearance varies」 | 不得暗示为 Flaia 自有牌号 |
| 示意图/渲染图 | 注明「Illustration」/「Schematic」 | 不得与实拍混排无标注 |
| 通用图（客户图未到） | 角标「Illustrative scenes」或「Image to be supplied」 | 按 D08 上线后 CMS 替换 |

检查方法：逐图核对 `alt`、图注、角标、页面正文四处口径一致；任何「实拍」暗示但实为目录图/示意图的组合判 P0。

---

## 4. OG 规格

### 4.1 当前状态

- 87 个页面（29 × 3，404 除外）全部使用 `https://www.falaiya.com/assets/og-banner.jpg`，尺寸 1200×406，meta 同步 1200×406。
- `twitter:card = summary_large_image`；无 `og:image:alt`。
- 无 per-locale、per-template 差异。

### 4.2 目标规格

| 项 | 要求 |
|---|---|
| 尺寸 | 1200×630（1.91:1），必备；另可提供 1200×1200 方形备选（可选） |
| 格式 | JPG（质量 85）或 PNG；sRGB；≤300 KB |
| 安全区 | 四边 ≥60px；标题不超过 2 行；最小字号 ≥32px（1200 宽下） |
| 内容 | 品牌标识 + 一句价值主张 + 产品/场景图；不使用小字、联系方式、二维码 |
| 文案 | 英文默认；RU/AR 若本地化，文字相应翻译，AR 版文字右对齐、图形不镜像品牌标识 |
| URL | 绝对 HTTPS；`og:url` 与 canonical 一致 |
| Meta | `og:image:width=1200`、`og:image:height=630`、`og:image:alt`、`twitter:image` 同步 |
| 回退 | 任一模板无专属 OG 时使用默认 `og-default.jpg`，不得 404 |

### 4.3 模板 → OG 矩阵

| 模板 | OG 类型 | 文案建议（英文） | 优先级 |
|---|---|---|---|
| 首页 | 品牌默认 | Food emulsifiers, thoughtfully supplied | P1 |
| 关于 | 品牌默认 | Food emulsifier supply from China | P2 |
| 产品总览 | 品牌 + 产品拼图 | Food emulsifier product range | P1 |
| 产品详情 | 产品图 + 产品名 | GMS — Mono- and Diglycerides of Fatty Acids | P2 |
| 应用总览 | 场景拼图 | Emulsifiers by food application | P2 |
| 应用详情 | 场景图 + 应用名 | Bakery emulsifier applications | P2 |
| 质量与供应 | 实验室图 | Quality, documentation & supply | P2 |
| 博客总览 | 品牌默认 | Food emulsifier insights | P3 |
| 博客文章 | 标题卡 | 文章标题（≤2 行） | P3 |
| 联系 | 品牌默认 | Contact Flaia | P2 |
| 询盘工具页 | 品牌默认 | Enquiry preparation | P3 |
| 隐私 | 品牌默认 | Privacy notice | P3 |
| 404 | 品牌默认（noindex） | — | P3 |

> 参考站现状（单图）可作为上线最低要求；上表为品牌资产到位后的目标。未提供专属图时，默认 OG 必须存在且尺寸正确。

### 4.4 OG 验收

1. Facebook Sharing Debugger / LinkedIn Post Inspector 抓取，确认 1200×630、标题、描述、URL。
2. 微信/X/Slack 至少各预览一次，确认不裁掉文字。
3. 三语页面分别检查 `og:locale`（`en_US` / `ru_RU` / `ar_AR`）与 `og:url`。
4. AR 页 OG 若用英文默认图，不视为缺陷；若用 AR 文案，必须右对齐且不被裁切。

---

## 5. favicon 规格

### 5.1 当前缺陷

- `favicon.png` 为 180×60（3:1），浏览器标签按正方形区域显示，会出现左右留白或裁切。
- 仅一个 `<link rel="icon" type="image/png">`，缺 `.ico`、apple-touch-icon、manifest。
- 沿用参考站 FALAIYA 图形，最终不得交付（D19）。

### 5.2 目标资产集

| 文件 | 尺寸 | 格式 | 用途 | 要求 |
|---|---|---|---|---|
| `favicon.ico` | 16×16、32×32、48×48 多尺寸 | ICO | 浏览器标签/书签 | 小尺寸可辨识；不放大细节 |
| `favicon-32.png` | 32×32 | PNG | 现代浏览器 | 透明或白底 |
| `apple-touch-icon.png` | 180×180 | PNG | iOS 主屏 | 不透明底色，图形占 80%，圆角由系统裁 |
| `icon-192.png` | 192×192 | PNG | Android/PWA | 透明底 |
| `icon-512.png` | 512×512 | PNG | PWA/结构化数据 | 透明底 |
| `icon-maskable-512.png` | 512×512 | PNG | Android 自适应 | 图形在中间 80% 安全区 |
| `site.webmanifest` | — | JSON | PWA 元数据 | `name`、`short_name`、`icons`、`theme_color=#425d47`、`background_color=#ffffff` |

### 5.3 图形规则

- favicon 必须使用**图标标记**（icon mark），不得直接缩窄版 Logo；无图标时用占位方块，见 05。
- 16×16 下线条 ≥1.5px 等效；避免细线、渐变、文字。
- 深色/浅色浏览器主题下均需可辨；必要时提供 `media="(prefers-color-scheme: dark)"` 变体（P3）。
- 与 Logo 同源，不单独设计新图形。

### 5.4 HTML 引用

```html
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
```

### 5.5 favicon 验收

- 浏览器标签 16px、书签 32px、iOS 主屏 180px、Android 主屏 192/512px 均清晰。
- 标签页不出现拉伸、留白、模糊。
- 缓存更新后（`?v=` 或文件名哈希）旧图标不残留。
- 最终交付不含 `falaiya` 命名的图标文件。

---

## 6. 资产验收方法

| 检查 | 方法 | 通过标准 |
|---|---|---|
| 尺寸/格式 | `identify` / `file` / 构建脚本读取 | 与 §2.2 一致 |
| 体积 | `du -h` / 构建报告 | 不超过上限；首屏总图 ≤400 KB |
| 比例 | 渲染截图量取 | 无拉伸；4:3 contain 留边一致 |
| alt | DOM 扫描 | 0 个缺 alt；0 个空泛 alt；示意图/目录图有标注 |
| 尺寸声明 | DOM 扫描 | 内容图 100% 有 `width`/`height` 或 `aspect-ratio` |
| CLS | Lighthouse / PerformanceObserver | ≤0.1 |
| OG | 社交调试器 | 1200×630、标题/描述/URL 正确 |
| favicon | 多端实机 | 16/32/180/192/512 均正常 |
| 品牌合规 | 资源扫描 | 最终交付 0 处 `falaiya-logo` / `falaiya` favicon 引用 |
