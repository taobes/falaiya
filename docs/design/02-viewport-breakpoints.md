# 02 · 3 视口 + 断点矩阵

- 目的：落实 D17「全页 3 视口 + 断点 + DOM 对比」。
- 基线：参考站 `website/assets/site.css`（1,509 行）与 `site.js`。
- 说明：`web/` 未提供，本文档先固定测试条件、断点期望与对比方法；`web/` 就绪后直接执行。

---

## 1. 基准视口

### 1.1 三个必测视口

| 代号 | 尺寸（CSS px） | DPR | 代表设备 | 必测范围 | 用途 |
|---|---|---:|---|---|---|
| **D** | 1440 × 900 | 1 | 桌面笔记本 | 12 关键页 + 全量页面 | 主验收视口；1240 内容宽居中，左右留白 100px |
| **T** | 1024 × 768 | 1 | 平板横屏 | 12 关键页 + 全量页面 | 命中 1000–1200 断点区间；检验导航折叠、双栏压缩、表格 |
| **M** | 390 × 844 | 3 | 手机（iPhone 14 级别） | 12 关键页 + 全量页面 | 主移动验收视口；命中 380–420 断点区间 |

### 1.2 补充视口（抽测，不替代基准）

| 代号 | 尺寸 | 必测页面 | 目的 |
|---|---|---|---|
| D2 | 1920 × 1080 | KP-01、KP-03、KP-04、KP-12 | 内容宽封顶 1240 后的留白与背景延伸 |
| L | 1280 × 800 | KP-01、KP-04、KP-10 | 1200 断点刚过、导航仍为桌面态 |
| T2 | 768 × 1024 | KP-01、KP-04、KP-10 | 平板竖屏，命中 700–1000 区间 |
| M2 | 375 × 667 | KP-01、KP-04、KP-10 | 小屏 iPhone，检验 380 断点上方 |
| M3 | 360 × 800 | KP-01、KP-03、KP-10 | Android 常见宽度，检验 380 断点下方 |

### 1.3 环境固定

- 浏览器：Chrome/Chromium 稳定版，同一版本号；同一容器镜像；禁用扩展、深色模式、阅读模式。
- 视口：使用 `viewport` 固定宽高，不启用「设备模拟」的触摸/UA 差异，避免额外变量。
- 动画：截图前等待图片 `complete`、字体 `document.fonts.ready`、轮播停在第一帧；另做一轮 `prefers-reduced-motion: reduce` 检查。
- 缩放：浏览器缩放 100%，系统字体缩放默认。
- 字体：参考站正文字体为 `Arial, 'Segoe UI', sans-serif`（[site.css L692](../../website/assets/site.css#L692)），阿语为 `Tahoma, "Segoe UI", Arial`（[L1379](../../website/assets/site.css#L1379)）。Linux 容器通常回退到 Liberation Sans/DejaVu，字形差异本身不判缺陷，但**换行位置、溢出、按钮高度**必须按本文档检查。
- 截图：`fullPage: true` 全页 + 首屏 `viewport` 各一张；固定 `deviceScaleFactor`，不后处理缩放。

---

## 2. 基线锁（D10）

### 2.1 文件基线

| 文件 | 行数 | sha256（v1.3 参考站） | 验收 |
|---|---:|---|---|
| `assets/site.css` | 1,509 | `07de5ffebaf9928bada0b93a619fa1b114623e35ff75a30180352ea774440729` | 新站构建产物必须同源；若走构建，产出需与源逐字节一致或提供差异说明 |
| `assets/site-applications.css` | 56 | `da38c00390a95c75179ac4e748da89623429fd6bffc5fc443585a5d3d01a4146` | 如仍使用，需一致 |
| `assets/site.js` | 212 | `2bc0d22b726d996f320f5ec739f44f4b86989f4fbb3d863fa16efc1c9e56d5d4` | 行为基线：菜单、返回顶部、筛选、表单草稿、分类筛选 |
| `assets/favicon.png` | 180×60 | `d7f4907ba3c6e70065c5ea630c2a683ffd3cab319f94db37d11fd8613eeda0de` | **非最终**，见 04/05 |
| `assets/falaiya-logo.webp` | 360×120 | `9e10e24c0975b64bf5d304c955f9bca126b4dbc24433ae7e4e4a724bc3353818` | **最终交付不得沿用**（D19） |
| `assets/og-banner.jpg` | 1200×406 | `95c52928e07d3a611b92158b68cbc1a95f0cd8a305904b425dbe5d8d59a5b9b5` | 待替换为 1200×630 品牌版，见 04 §4 |

### 2.2 计算样式基线（D 视口，1440px）

| 选择器 | 属性 | 期望值 | 证据 |
|---|---|---|---|
| `body` | font-size / line-height | 16px / 1.75 | [L692](../../website/assets/site.css#L692) |
| `h1` | font-size / line-height | 38px / 1.24 | [L694](../../website/assets/site.css#L694) |
| `h2` | font-size / line-height | 30px / 1.3 | [L695](../../website/assets/site.css#L695) |
| `h3` | font-size / line-height | 21px / 1.4 | [L696](../../website/assets/site.css#L696) |
| `.wrap` | width | `min(1240px, 100% - 80px)` | [L698](../../website/assets/site.css#L698) |
| `.section` | padding-block | 64px | [L699](../../website/assets/site.css#L699) |
| `.header-row` | height | 86px | [L707](../../website/assets/site.css#L707) |
| `.header-row .brand` | width | 170px（图片高 58px） | [L708-L709](../../website/assets/site.css#L708-L709) |
| `.button` | min-height / padding / radius | 46px / 12px 24px / 4px | [L715](../../website/assets/site.css#L715) |
| `.home-banner` | min-height | 535px | [L39](../../website/assets/site.css#L39) |
| `.home-banner h1` | font-size | `clamp(32px, 2.65vw, 48px)` | [L942](../../website/assets/site.css#L942) |
| `.product-layout` | grid | 235px + 1fr；分组侧栏层 gap 32px | [L1322](../../website/assets/site.css#L1322) |
| `.product-main-image img` | height / fit | 250px / contain，底色 `#151b16` | [L808](../../website/assets/site.css#L808) |
| `.data-table` | font-size | 14px / 1.75 | [L821](../../website/assets/site.css#L821) |
| `.contact-grid` | grid | 0.8fr 1.2fr | [L213](../../website/assets/site.css#L213) |
| `.footer-grid` | grid | 1.2fr .8fr 1fr 1.2fr | [L921](../../website/assets/site.css#L921) |
| `:focus-visible` | outline | 2px solid `#9b5f36`，offset 4px | [L721](../../website/assets/site.css#L721) |

> 计算样式对比用 `getComputedStyle` 读取上述选择器，允许 ±1px 取整差异；字号、行高、颜色必须完全一致。

---

## 3. 断点矩阵

### 3.1 有效断点总览

参考站存在两套叠加的响应式层（早期 `styles.css` 层与后期 `ui-refinement` 层），有效断点如下。测试宽度取 **断点值、断点值−1、断点值+1** 三档。

| # | 断点 | 影响范围 | 期望行为 | 证据 | 测试宽度 |
|---:|---|---|---|---|---|
| B0 | 1240（内容上限） | `.wrap` | 视口 >1320 时内容宽封顶 1240，左右居中；背景/色带全宽 | [L698](../../website/assets/site.css#L698) | 1320 / 1321 / 1319 |
| B1 | 1200 | 页头、内容宽、首页 | `.wrap` 改为 `100% - 64px`；品牌 148px；导航 12px；页头 CTA 11px；hero h1 32px；产品目录缩略列 150px；页脚 gap 28 | [L956-L973](../../website/assets/site.css#L956-L973) | 1200 / 1199 / 1201 |
| B2 | 1180 | **仅 RU/AR** 页头 | `.localized-parity` 页头高 80、出现汉堡菜单、导航变下拉、语言入口仍显示 | [L1384-L1391](../../website/assets/site.css#L1384-L1391) | 1180 / 1179 / 1181（RU、AR） |
| B3 | 1150 | 旧层：页头/产品布局 | 品牌 145px 规则被 B1 的 148px（更高优先级）覆盖，实际仍 148px；产品/博客侧栏 210px；首页四卡 gap 17px；文章侧栏 230px | [L241-L252](../../website/assets/site.css#L241-L252)、[L529-L535](../../website/assets/site.css#L529-L535) | 1150 / 1149 / 1151 |
| B4 | 1100 | Hero、产品详情 | Hero 文案区收窄、h1 28px；产品摘要改单列；产品标题 34px；产品主图 310px | [L645-L652](../../website/assets/site.css#L645-L652)、[L1285-L1289](../../website/assets/site.css#L1285-L1289) | 1100 / 1099 / 1101 |
| B5 | 1000 | **EN/RU/AR** 页头、移动布局 | 页头 80px；汉堡菜单出现；导航绝对定位下拉；**`.language` 隐藏**；内容宽 `100% - 48px`；section 48px；产品侧栏隐藏、显示移动目录；质量页双栏改单列 | [L974-L1022](../../website/assets/site.css#L974-L1022)、[L982](../../website/assets/site.css#L982)、[L1345-L1350](../../website/assets/site.css#L1345-L1350) | 1000 / 999 / 1001 |
| B6 | 900 | 旧层：页头/轮播/网格 | 页头 78px；hero min-height 490、h1 39px；公司图高度缩小；产品范围索引 3 列；应用网格 2 列；文章侧栏 2 列 | [L253-L320](../../website/assets/site.css#L253-L320) | 900 / 899 / 901 |
| B7 | 700 | 主移动断点 | 内容宽 `100% - 36px`；section 40px；品牌 132px；首页所有双栏改单列；应用网格 1 列；产品/博客侧栏 1 列；表格进入横向滚动（`min-width` 460/580）；表单单列、输入 16px/48px；页脚 2 列 | [L1023-L1181](../../website/assets/site.css#L1023-L1181) | 700 / 699 / 701 |
| B8 | 600 | 旧层：小屏 | 内容宽 `100% - 32px`；品牌实际 132×48（126×46 规则被 B7 覆盖）；hero 440；utility 只留邮箱；买家条改 2×2；语言入口恢复显示；表格由 B7 接管为 13px；锚点导航横向滚动；说明条 11px | [L321-L478](../../website/assets/site.css#L321-L478)、[L1364-L1367](../../website/assets/site.css#L1364-L1367) | 600 / 599 / 601 |
| B9 | 500 | 仅 RU/AR 页头 | 页头 CTA 隐藏；语言入口强制显示；品牌 120px | [L1396-L1400](../../website/assets/site.css#L1396-L1400) | 500 / 499 / 501（RU、AR） |
| B10 | 480 | 页头 CTA | 存在语言开关时隐藏「Request a Quote」 | [L1368-L1370](../../website/assets/site.css#L1368-L1370) | 480 / 479 / 481 |
| B11 | 420 | 产品目录 | 目录缩略列 86px；产品名 21px；主图 245px | [L1314-L1320](../../website/assets/site.css#L1314-L1320) | 420 / 419 / 421 |
| B12 | 380 | 极窄屏 | 品牌 EN 112px、RU/AR 120px（localized 规则优先级更高）；CTA 10px；目录 88px；产品卡标题 18–20px | [L1182-L1190](../../website/assets/site.css#L1182-L1190)、[L1399](../../website/assets/site.css#L1399) | 380 / 379 / 381 |

### 3.2 断点组合判定

| 宽度区间 | 页头状态 | 语言入口 | 侧栏 | 表格 | 表单 |
|---|---|---|---|---|---|
| >1200 | 桌面导航，86px | 显示 | 235px 侧栏 | 正常表格 | 两列 |
| 1001–1200 | 桌面导航，导航 12px | 显示 | 235px | 正常 | 两列 |
| **1001–1180（RU/AR）** | **汉堡菜单（1180 起）** | 显示 | 235px | 正常 | 两列 |
| 901–1000 | 汉堡菜单 | **隐藏（OD-01）** | 移动目录 | 正常 | 两列 |
| 701–900 | 汉堡菜单 | **隐藏（OD-01）** | 移动目录 | 正常 | 两列 |
| 601–700 | 汉堡菜单 | **隐藏（OD-01）** | 1 列 | 横向滚动 | 单列，16px 输入 |
| 481–600 | 汉堡菜单 | 显示 | 1 列 | 横向滚动 | 单列 |
| 421–480 | 汉堡菜单，CTA 隐藏 | 显示 | 1 列 | 横向滚动 | 单列 |
| 381–420 | 汉堡菜单 | 显示 | 1 列 | 横向滚动 | 单列 |
| ≤380 | 汉堡菜单，品牌 112px | 显示 | 1 列 | 横向滚动 | 单列 |

> 601–1000 区间的语言入口缺失是 OD-01 的直接证据：任何一张该宽度截图缺少语言入口，均按 P0 记录，直到用户拍板。

---

## 4. DOM / 结构对比

### 4.1 对比对象

- 12 个模板各取 1 个 EN 代表页 + AR 代表页（KP-01/KP-04/KP-05/KP-10/KP-12）。
- 参考站：`website/`；新站：`web/` 构建产物（待提供）。

### 4.2 允许差异（白名单）

| 类别 | 允许项 | 说明 |
|---|---|---|
| 品牌事实 | `FALAIYA` → `Flaia`、`falaiya.com` → `flaiafood.com`、公司全称、版权年份 | D04 |
| 链接 | `.html` → 干净路径；`/en/*` 仅 301；新站内部链接 | D02 |
| 语言 | `lang`、`dir`、hreflang、语言入口显隐 | D03 |
| 资产 | Logo、OG、favicon、真实产品/应用图替换 | D08/D19 |
| 技术增强 | 表单 `action`/`method`、`aria-live`、loading/error/success 容器、Sanity 预览标记 | D11/D14 |
| 图片 | 新增 `srcset`/`sizes`/`width`/`height`/`decoding` | 性能优化，不得改变渲染尺寸 |
| 空白 | 缩进、换行、属性顺序 | 不影响结构 |

### 4.3 禁止差异

- 删除/重命名参考站的区块级类名（如 `.home-banner`、`.buyer-strip`、`.product-layout`、`.range-sidebar`、`.table-scroll`、`.form-feedback`）。
- 改变标题层级（每页必须且只能有 1 个 `h1`；不得跳级）。
- 改变栅格列数、断点值、容器宽度、字号/行高 token。
- 用 Tailwind preflight 重置既有元素；新增组件必须限定作用域。
- 用 JS 注入首屏关键内容导致无 JS 时空白。

### 4.4 对比方法

1. 取 `document.body` 的 DOM 树，按「标签名 + 稳定类名（排除状态类 `is-*`/`open`/`shown`）+ 层级」序列化。
2. 参考站与新站逐节点 diff；差异必须落入 §4.2 白名单，否则记为 P1。
3. 另取 20 个关键选择器的 `getComputedStyle`（§2.2），逐项比对。
4. 表单页额外比对控件顺序、`name`、`required`、`maxlength`、`autocomplete`。

---

## 5. 像素对比与截图规范

### 5.1 截图命名

```text
{locale}-{pageKey}-{viewport}-{width}x{height}-{pass}.png
例：en-KP04-D-1440x900-default.png
    ar-KP10-M-390x844-reduced-motion.png
```

- `locale`：`en` / `ru` / `ar`
- `pageKey`：`KP01`…`KP13`，全量页用 `home` / `product-gms` / `application-bakery` 等页面键
- `viewport`：`D` / `T` / `M` / `D2` / `L` / `T2` / `M2` / `M3`
- `pass`：`default` / `reduced-motion`

### 5.2 像素阈值

| 场景 | 阈值 | 处置 |
|---|---|---|
| 参考站 vs 新站（品牌/文案遮罩后） | 差异像素 ≤ **0.15%** 且无连续 8×8 区块 | 超出即 P1，定位到选择器 |
| 新站自身断点前后（1199 vs 1200 等） | 只做人工目检，不做像素阈值 | 检查是否出现半折叠、重叠、横向滚动 |
| 文本换行 | 不设像素阈值 | 逐段检查孤字、断词、按钮文字换行 |

### 5.3 遮罩区域（像素对比前）

- 页头/页脚 Logo 区域。
- 品牌名、公司全称、邮箱、电话、地址、版权。
- 语言入口文案（`EN/Русский/العربية`）。
- 产品名/规格中的事实纠错区域（D05/D07）。
- 轮播图与图片区域（如资产已替换）。

### 5.4 截图前置检查

- 无横向滚动条（`document.documentElement.scrollWidth <= innerWidth + 1`）。
- 所有 `img` 已完成加载；无破图。
- 字体已加载；无 FOIT/FOUT 残留。
- 轮播暂停在第一帧；`details` 默认闭合；移动菜单默认关闭。
- 表单为初始态；错误/成功态单独截图，不复用初始态。

---

## 6. 断点执行清单

| 检查 | 通过标准 | 方法 |
|---|---|---|
| 无横向溢出 | 每个断点宽度 `scrollWidth ≤ innerWidth + 1` | 控制台/脚本读取 |
| 页头不跳动 | 同宽度滚动前后页头高度不变；sticky 不遮挡锚点 | 截图 + `scroll-padding-top` 检查（[L691](../../website/assets/site.css#L691)） |
| 汉堡菜单 | 打开后导航完整、可滚动、Esc 关闭、焦点返回按钮 | 交互测试 |
| 语言入口 | 除 OD-01 区间外均可见；缺失译文时不出现 | 三语逐页 |
| 栅格折叠 | 列数按 §3.1 变化，无半列、无孤卡 | 截图 |
| 表格 | ≤700 进入 `.table-scroll` 横向滚动，首列不被裁切，焦点可见 | 截图 + 键盘 |
| 表单 | ≤700 单列；输入 16px 防 iOS 缩放；按钮全宽不溢出 | 截图 + 真机 |
| 图片 | 不拉伸、不裁掉主体；4:3 产品图 contain 留边一致 | 截图 |
| 页脚 | 4 列 → 2 列 → 1 列，社交占位不换行错位 | 截图 |
| 动效 | 轮播、hover、滚动在 reduced-motion 下关闭或即时 | 系统设置模拟 |
