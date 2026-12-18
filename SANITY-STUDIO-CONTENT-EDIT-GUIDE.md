# Sanity Studio 内容修改操作单（非技术版）

> 只做两件事：改隐私页一段话、给联系页同意文案补空格。
> 全部操作在 Sanity Studio 网页里完成，不需要命令行，不需要 token，不新建任何文档。
> 预计用时：15–20 分钟（含发布与检查）。

- 项目：`r6l7lo43`
- 数据集：`production`（务必确认不是 `development`）
- 站点语言：英文 `en`（根路径）、俄文 `ru`（`/ru/`）、阿文 `ar`（`/ar/`），每种语言是**独立文档**，需要分别改。

---

## 1. 进入 Studio 与登录

1. 打开网址：
   - 部署完成后：`https://www.flaiafood.com/studio`
   - 项目尚未部署时，由团队提供可访问的预览地址，形如 `http://<预览域名>/studio`（本机验证可用 `http://localhost:3100/studio`）。
2. 首次打开会要求登录：使用团队邀请你的账号（Google / GitHub / 邮箱密码任一），必要时输入邮箱收到的验证码。
3. 登录后看左上角项目名，应为 **Flaia**；如果顶部数据集下拉显示的不是 `production`，点开切换到 `production`。
4. 左侧栏进入 **Structure（结构）**，能看到 `Page / 页面`。

> 看不到项目或提示无权限：请不要自行注册新项目，把登录邮箱截图发给团队管理员开通。

---

## 2. 找到要改的文档

三种方式任选，推荐第 1 种（最准）：

| 文档 | 语言 | 文档 `_id` | 标题（Studio 里显示） |
| --- | --- | --- | --- |
| 隐私页 | 英文 | `page-en-privacy` | Privacy notice \| Flaia Food Ingredients |
| 隐私页 | 俄文 | `page-ru-privacy` | Уведомление о конфиденциальности — Flaia Food Ingredients |
| 隐私页 | 阿文 | `page-ar-privacy` | إشعار الخصوصية — Flaia Food Ingredients |
| 联系页 | 英文 | `page-en-contact` | Contact & enquiries \| Flaia Food Ingredients |
| 联系页 | 俄文 | `page-ru-contact` | Контакты и запросы — Flaia Food Ingredients |
| 联系页 | 阿文 | `page-ar-contact` | الاتصال والاستفسارات — Flaia Food Ingredients |

- **方式 1（推荐）**：点顶部搜索框，输入 `_id == "page-en-privacy"` 回车，直接打开该文档（把引号里的 ID 换成表中对应值）。
- **方式 2**：左侧 `Page / 页面` → 列表里按标题找到上表标题 → 打开。
- **方式 3**：搜索标题关键字，如 `Privacy notice`。

打开后确认三点：语言字段与目标语言一致、Slug 为 `privacy` / `contact`、Translation key 为 `privacy` / `contact`。**不要修改这三项。**

---

## 3. 隐私页：替换“External services”段落（三篇文档各改一次）

### 3.1 字段路径（三篇相同）

```
Page / 页面
└─ Content（内容）
   └─ Sections（区块）
      ├─ [0] Page header      ← 不要动
      └─ [1] Rich text        ← 打开这一条
         └─ 正文编辑区（从 "Enquiry information" 开始）
            ├─ 小标题：External services
            └─ 其下方段落          ← 只改这一段
```

技术坐标（供团队核对）：`sections[_key="k-sections-1"]`（类型 `richText`）→ `body[]` → 段落块 `_key="b11"` → 文本 `_key="s10"`。

### 3.2 只改这一段，别动别的

- 只替换 “External services” 小标题**下面那一段正文**。
- 不要改小标题、其它段落、最后一个 “pending legal review” 小字注、页头、Slug、Translation key、SEO。
- 三篇文档分别改，改完一篇再改下一篇。

### 3.3 当前文本 → 替换文本（可直接复制）

**英文 `page-en-privacy`**

当前（删掉）：

```
This website uses locally stored assets and no third-party analytics, external fonts or tracking cookies. Telephone and email links open the corresponding applications on your device.
```

替换为：

```
Images on this website are delivered by Sanity's image CDN. The website uses no third-party analytics, external fonts or tracking cookies. Telephone and email links open the corresponding applications on your device.
```

**俄文 `page-ru-privacy`**

当前（删掉）：

```
Сайт использует локальные файлы оформления и не подключает стороннюю аналитику, внешние шрифты или отслеживающие файлы cookie. Ссылки на телефон и почту открывают приложения на вашем устройстве.
```

替换为：

```
Изображения на сайте доставляются через CDN изображений Sanity. Сайт не подключает стороннюю аналитику, внешние шрифты или отслеживающие файлы cookie. Ссылки на телефон и почту открывают приложения на вашем устройстве.
```

**阿文 `page-ar-privacy`**

当前（删掉）：

```
يستخدم الموقع ملفات محلية ولا يحمّل تحليلات خارجية أو خطوطاً خارجية أو ملفات تعريف ارتباط للتتبع. تفتح روابط الهاتف والبريد التطبيقات المناسبة على جهازك.
```

替换为：

```
تُقدَّم صور هذا الموقع عبر شبكة توصيل الصور (CDN) الخاصة بـ Sanity. ولا يستخدم الموقع تحليلات خارجية أو خطوطاً خارجية أو ملفات تعريف ارتباط للتتبع. تفتح روابط الهاتف والبريد التطبيقات المناسبة على جهازك.
```

> 阿文是从右到左书写，复制整段粘贴即可，不要手动调整标点顺序。

---

## 4. 联系页：给同意文案补空格（三篇文档各改两个字段）

### 4.1 字段路径（以实际数据为准）

同意文案不在 `siteSettings`，而在**联系页文档**里：

```
Page / 页面 → Contact & enquiries（对应语言）
└─ Content（内容）
   └─ Sections（区块）
      ├─ [0] Page header        ← 不要动
      └─ [1] Contact grid       ← 打开这一条
         └─ Form（表单）         ← 展开
            ├─ Consent text before link   ← 字段 1
            ├─ Consent link label         ← 不要动
            └─ Consent text after link    ← 字段 2
```

技术坐标：`sections[_key="k-sections-1"]`（类型 `contactGrid`）→ `form.consentBefore` / `form.consentLinkLabel` / `form.consentAfter`。

### 4.2 三语均受影响，当前值与修正值

| 文档 | 字段 | 当前值 | 改为（注意首/尾空格） |
| --- | --- | --- | --- |
| `page-en-contact` | Consent text before link | `I have read the` | `I have read the `（末尾多一个空格） |
| `page-en-contact` | Consent text after link | `and agree to use my information to prepare this enquiry.` | ` and agree to use my information to prepare this enquiry.`（开头多一个空格） |
| `page-ru-contact` | Consent text before link | `Я прочитал(а)` | `Я прочитал(а) `（末尾一个空格） |
| `page-ru-contact` | Consent text after link | `и согласен(на) использовать мои данные для подготовки этого запроса.` | ` и согласен(на) использовать мои данные для подготовки этого запроса.`（开头一个空格） |
| `page-ar-contact` | Consent text before link | `قرأت` | `قرأت `（末尾一个空格） |
| `page-ar-contact` | Consent text after link | `وأوافق على استخدام بياناتي لإعداد هذا الاستفسار.` | ` وأوافق على استخدام بياناتي لإعداد هذا الاستفسار.`（开头一个空格） |

- `Consent link label`（privacy notice / уведомление о конфиденциальности / إشعار الخصوصية）**保持不变**。
- 只在这 6 个输入框里加空格，其它字段不要碰。
- 保存后如果空格被自动去掉（个别浏览器会 trim），不要反复尝试：把现象截图反馈团队，由开发侧处理。**不要猜、不要改别的字段。**

---

## 5. 发布与生效

1. 改完一篇文档后，点右下角 **Publish**（发布）。看到 “Published” 提示即成功。
2. 页面会在 **最多 300 秒（5 分钟）** 内自动更新（ISR 缓存）。
3. 5 分钟后仍未更新：先强制刷新浏览器（Windows `Ctrl+F5` / Mac `Cmd+Shift+R`），仍无变化再联系团队手动触发刷新。
4. 三篇隐私文档、三篇联系文档都要各自 Publish（共 6 次）。

---

## 6. 发布后验证（逐条打勾）

打开页面后按 `Ctrl+F` 搜索关键词最快。

**隐私页**

- [ ] `https://www.flaiafood.com/privacy`：External services 段落以 **“Images on this website are delivered by Sanity's image CDN.”** 开头；其余段落与改前一致；末尾仍保留 “This notice describes the current enquiry flow and is pending legal review.”
- [ ] `https://www.flaiafood.com/ru/privacy`：对应段落以 **“Изображения на сайте доставляются через CDN изображений Sanity.”** 开头。
- [ ] `https://www.flaiafood.com/ar/privacy`：对应段落以 **“تُقدَّم صور هذا الموقع عبر شبكة توصيل الصور (CDN) الخاصة بـ Sanity.”** 开头；页面仍是从右到左排版。
- [ ] 三页标题、网址、页脚未变化。

**联系页**

- [ ] `https://www.flaiafood.com/contact`：勾选框文案显示为 **“I have read the privacy notice and agree to use my information to prepare this enquiry.”**（单词之间都有空格，没有 “theprivacy” / “noticeand”）。
- [ ] `https://www.flaiafood.com/ru/contact`：俄文同理，单词间有空格。
- [ ] `https://www.flaiafood.com/ar/contact`：阿文同理，单词间有空格，排版仍从右到左。
- [ ] 点击文案里的 “privacy notice” 链接能打开隐私页；勾选框仍为必填；表单其它字段、按钮文字未变化。
- [ ] 三页的表单没有出现布局错位或换行异常。

**通用**

- [ ] 用无痕窗口再看一次（排除缓存影响）。
- [ ] 未改动其它页面（随便打开首页确认正常）。

---

## 7. 改错了怎么回滚

1. 打开被改错的文档。
2. 点右上角 **History（时钟图标）**，右侧出现版本时间线。
3. 找到修改前的时间点，点该版本 → 点 **Restore（恢复）**。
4. 恢复后文档会变成“未发布的草稿”，**必须再点一次 Publish** 才对外生效。
5. 5 分钟后按第 6 节重新验证。

> 也可以在 History 里直接对比两个版本的差异，确认恢复到正确版本再发布。

---

## 8. 红线（务必遵守）

1. **不要新建文档**，不要复制文档。
2. **不要改** Slug、Translation key、Title、SEO 字段、Language。
3. **不要动** Page header 区块、其它段落、其它区块。
4. **不要跨语言改**：英文只改 `page-en-*`，俄文只改 `page-ru-*`，阿文只改 `page-ar-*`。
5. **不要删除**任何区块或段落，只替换文字。
6. 找不到字段、文档标题对不上、或 Studio 提示冲突：**停下来**，截图 + 复制文档 ID（文档右上角 `⋯` 菜单 → Copy document ID）发给团队，不要猜着改。
7. 只改本操作单列出的 9 个文本位置（隐私 3 段 + 联系页 6 个输入框）。

---

## 9. 一页式勾选清单

**准备**

- [ ] 已登录 Studio，左上角项目为 Flaia，数据集为 `production`
- [ ] 已确认当前文档 `_id` 与语言匹配

**隐私页（3 篇）**

- [ ] `page-en-privacy`：替换 External services 段落 → Publish
- [ ] `page-ru-privacy`：替换 External services 段落 → Publish
- [ ] `page-ar-privacy`：替换 External services 段落 → Publish

**联系页（3 篇，每篇 2 个字段）**

- [ ] `page-en-contact`：Consent text before link / after link 补空格 → Publish
- [ ] `page-ru-contact`：Consent text before link / after link 补空格 → Publish
- [ ] `page-ar-contact`：Consent text before link / after link 补空格 → Publish

**发布后验证**

- [ ] `/privacy`、`/ru/privacy`、`/ar/privacy` 新措辞已出现，其它段落未变
- [ ] `/contact`、`/ru/contact`、`/ar/contact` 同意文案空格正常
- [ ] 隐私链接可点、勾选必填、无布局错位
- [ ] 无痕窗口复验通过

**完成信息**

- 完成时间：____________________
- 操作人：______________________
- 备注 / 遇到的问题：____________________________________________
