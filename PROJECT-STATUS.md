# Flaia 外贸站 · 项目交接说明

> 给后续接手的 Agent：先读这份，再去团队知识里读「决策基线（v6，2026-12-20）」。基线是硬约束，本文件只是导航与现状，两者冲突时以基线为准。

最后更新：2026-12-23

## 1. 项目一句话

海南 Flaia（Hainan Flaia Industry Co., Ltd.）的 B2B 外贸展示型官网，英文主站 + 俄文 + 阿文，核心目标是海外客户信任感与询盘转化。全新构建，不承接旧站，无历史包袱。

## 2. 硬约束在哪

团队知识「团队工作规范 / 决策基线（v6，2026-12-20）」，编号 D01–D20。开工前必须读，并列出「决策 → 实现方式」映射；交付必须附决策对照表；发现基线冲突立即停下上报，不得自行选择替代方案，不得用「优化」「临时方案」解释偏离。

## 3. 技术栈

- Next.js 16.5.1 App Router + TypeScript + Tailwind CSS（不加载 preflight）
- site.css 1,509 行 1:1 移植，DOM 与类名保持不变（D10）；唯一例外是 D20 语言切换器
- Sanity 托管 CMS：项目 `r6l7lo43`，dataset `production`
- 部署（v6 起）：云厂商海外节点 VPS + Nginx 反向代理 + Node 常驻；Cloudflare 管 DNS/CDN
- 询盘：`/api/enquiry`（Node runtime）→ Resend / SMTP

## 4. 仓库与关键目录

仓库 `https://github.com/taobes/falaiya`

- `web/` 应用主体
- `web/app/[locale]/` 路由与页面
- `web/middleware.ts` `/en` 301、`x-pathname` 注入、本地化 404
- `web/components/layout/LanguageSwitch.tsx` + `web/styles/language-switcher.css` D20 胶囊切换器
- `web/lib/sanity/` **所有取数的唯一入口**，换 CMS 只需改这里
- `web/sanity/schemas/` 10 类核心类型 + 52 个 `pageSection` 区块
- `web/sanity/import/documents.ndjson` 141 份文档导入包
- `web/scripts/sanity|fixtures|visual/` 导入、fixture、视觉回归脚本
- `deploy/vps/` Nginx、systemd、发布与回滚脚本
- `VPS-SELFHOST-REPORT.md` 自托管交付报告与决策对照表
- `deploy/vps/README.md` VPS 部署运维手册

## 5. 内容规模

84 个内容页 + 404：`page` 42 + `productCategory` 33 + `blogPost` 9。另有 `product` 33、`productFamily` 11、`blogCategory` 12、`siteSettings` 1。合计 141 份文档、33 个图片资产。文档级 i18n，三语各一份（D11）；`productFamily` 语言中立，供三语共享产品事实。

## 6. 路由规则

- `/` 英文；`/ru` 俄文；`/ar` 阿文（RTL）
- `/en` 与 `/en/*` 仅 301 到对应根路径，不作 canonical（D02）
- 全部干净路径，不用 `.html`；`trailingSlash: false`
- 缺失译文直接 404，不回退英文（D03）

## 7. 已完成

- 三语站点 84 个内容页 + 404 全部完成
- Sanity schema v2.6：52 个区块，84 例 fixture DOM 0 diff，252 例 fixture 像素 0 diff
- 内容导入 141 份文档；`documents validate` 最终 0 error / 0 warning
- 询盘接口：zod 校验、Origin 白名单、蜜罐、内存限流、错误码、Resend/Mock；生产环境 `ENQUIRY_MAIL_PROVIDER=mock` 强制 503
- D20 胶囊语言切换器：桌面 `🌐 English ▾`、移动 `🌐 EN ▾`，27 组几何实测通过
- 视觉回归 420 例（28 页 × 3 语 × 5 视口）；12 个关键页截图已由用户口头签字
- 本地验收结论：**带已知项可交付**；`tsc`、`build`、84 路由、420 视觉、询盘与联系页测试全部通过
- 已知项处理结果：Fixed 2 / Accepted 3 / Blocked 3

## 8. 部署现状（最需要先看的一段）

**Vercel 方案已废弃。** 用户 2026-12-20 决定改自托管 VPS，基线随之升到 v6。

- 当前分支 `feat/vps-selfhost`，提交 `c9d5c6c272633801a9a26fe66ae342b69ab432dd`，信息「feat(deploy): 增加 VPS 自托管部署支持」，25 个文件，+1499 / −10
- **未推送**：环境无 GitHub 写权限，报 `remote: No anonymous write access`
- 远端同名分支指向旧提交 `be091a4`，将来推送需 `--force-with-lease=feat/vps-selfhost:be091a4`
- 曾导出补丁 `/workspace/falaiya-68lq1spo/feat-vps-selfhost-c9d5c6c.patch`，但该沙箱已回收，**不要把它当唯一来源**
- **服务器尚未购买**，因此 VPS 上的初始化、证书、DNS、安全组均未执行

自托管关键设计：

- `output: 'standalone'`，`outputFileTracingRoot` 指向仓库根，确保 `services/enquiry` 打进产物
- systemd 双实例蓝绿，未用 PM2（原生自启、journald、cgroup 限内存）
- 服务器端 `deploy.sh` / `rollback.sh`，未用 GitHub Actions（避免在 GitHub 存 SSH 私钥）
- ISR 实际缓存在 `.next/server/route-cache`，与 `.next/cache` 一起软链到 `/var/lib/flaia/isr-cache/<color>/`
- 回滚只切 Nginx upstream，旧版本进程保持运行（D16）
- 限流结论：自托管单机单进程，内存限流即全局限流，**不需要 Redis**

## 9. 改动后必须复跑的验证

- `npx tsc --noEmit`
- `npm run build`（88 个静态页面，0 条 Sanity fallback）
- 84 条内容 URL、4 条 `/en` 301、7 个本地化 404
- 询盘 9 种状态码：200 / 400 / 403 / 413 / 415 / 429 / 502 / 503 / OPTIONS
- 420 例视觉回归（无 CSS/组件改动时可退化为 84 URL DOM 逐字对比，但必须在交付说明里标注）

## 10. 未完成与阻塞

- **9 处 Studio 内容修改未执行**：3 篇隐私页的 "External services" 段落；3 篇联系页的 `consentBefore` / `consentAfter`（共 6 处）。操作单 `SANITY-STUDIO-CONTENT-EDIT-GUIDE.md` 与替换稿 `privacy-replacement-texts.txt` 已交付，等用户在 Studio 操作。
- **服务器未买**。规格结论：最低 2C4G；若压到 2C2G 必须把构建放 CI；必须配 2G swap；systemd 的 `MemoryMax` 要按最终配置改。
- **Blocked**：D12 客户 Sanity Organization 与角色配置、真实 Resend/SMTP 凭据、真实上线。
- 已放弃：Strapi 替代方案（用户 2026-12-20 确认放弃，D11 维持 Sanity）；飞书表格接入仅为可行性咨询，未动工。

## 11. 踩过的坑

- **沙箱是会话级的**：跨轮次会被重置，`/tmp`、`node_modules`、`.next` 全部消失。不要在里面跑长期服务当用户入口。
- **`localhost` 只指向执行环境本身**。给用户必须是平台预览地址或真实域名，直接给 localhost 一定打不开。
- Next 16 会提示 `middleware` 约定弃用，忽略即可，不要跑它建议的自动迁移。
- `/ru/` 与 `/ar/` 返回 308 跳到无尾斜杠，属正常（D02）。
- 端口：dev 默认 3000；曾用 3100；用户本机 3000 被占用。
- Sanity 文档 `_id` 不接受西里尔字母，非 ASCII 片段会自动加 6 位 hash。
- 字节相同的图片会导致导入挂起，已按 sha256 去重为 31 个唯一资产。

## 12. 用户偏好

- 中文沟通；每次结束必须明确写「✅ 本轮结束 / ⏳ 待你决定」，不能只发文件让他猜。
- 先给分析和选项，他拍板后才动手。
- 不接受偏离基线后的自行「优化」，发现冲突要停下问。
- 做站出身（PHP + MySQL + 云服务器），对 Node / Serverless / 托管 CMS 是新接触，解释要落到他熟悉的概念上。
