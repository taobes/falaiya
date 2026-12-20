# VPS 自托管交付报告（D09 / D16，基线 v6）

- 日期：2026-12-20
- 工作分支：`feat/vps-selfhost`（从 `feat/language-switcher-pill` 的 `8e810b6` 切出，未提交、未推送）
- 范围：把原 Vercel 部署替换为「云厂商海外节点 VPS + Nginx + Node 常驻 + Cloudflare DNS/CDN」
- 未改动：页面视觉、DOM、CSS、路由规则、内容、CMS、询盘接口业务逻辑

## 0. 结论

- **D09/D16 已完成可落地的自托管方案**：Next.js `standalone` 产物、systemd 双实例（blue/green）、Nginx 反代、ISR 持久缓存、一条命令发布、一条命令切流回滚。
- **本地生产模式验证通过**：`tsc`、`build`、84 条内容路由、4 条 `/en` 301、7 个本地化 404、询盘 9 类状态、ISR 300 秒真实再生、重启后缓存命中。
- **D10/D17 未退化**：84 个 URL 的 `title`、`canonical`、`hreflang` 与 `<body>` DOM 与改动前构建逐字一致（排除构建 ID 所在的 script）。
- **询盘内存限流：单机够用，不需要 Redis**（结论见第 4 节）。

## 1. 交付物

| 交付物 | 位置 |
| --- | --- |
| 部署/运维手册（初始化、发布、回滚、采购、凭据、监控、排障） | [deploy/vps/README.md](file:///workspace/falaiya-68lq1spo/deploy/vps/README.md) |
| Nginx 主配置 | [flaiafood.conf](file:///workspace/falaiya-68lq1spo/deploy/vps/nginx/flaiafood.conf) |
| Cloudflare 真实 IP | [real-ip.conf](file:///workspace/falaiya-68lq1spo/deploy/vps/nginx/real-ip.conf) |
| 安全响应头 / TLS / brotli | [security-headers.conf](file:///workspace/falaiya-68lq1spo/deploy/vps/nginx/security-headers.conf)、[tls.conf](file:///workspace/falaiya-68lq1spo/deploy/vps/nginx/tls.conf)、[brotli.conf](file:///workspace/falaiya-68lq1spo/deploy/vps/nginx/brotli.conf) |
| 蓝绿上游 | [upstream-blue.conf](file:///workspace/falaiya-68lq1spo/deploy/vps/nginx/upstream-blue.conf)、[upstream-green.conf](file:///workspace/falaiya-68lq1spo/deploy/vps/nginx/upstream-green.conf) |
| systemd 单元 | [flaia@.service](file:///workspace/falaiya-68lq1spo/deploy/vps/systemd/flaia@.service)、[flaia-health.service](file:///workspace/falaiya-68lq1spo/deploy/vps/systemd/flaia-health.service)、[flaia-health.timer](file:///workspace/falaiya-68lq1spo/deploy/vps/systemd/flaia-health.timer) |
| 发布脚本（构建 + 发布 + 切流） | [deploy.sh](file:///workspace/falaiya-68lq1spo/deploy/vps/scripts/deploy.sh) |
| 回滚脚本（Nginx 切流） | [rollback.sh](file:///workspace/falaiya-68lq1spo/deploy/vps/scripts/rollback.sh) |
| 一次性初始化脚本 | [install-server.sh](file:///workspace/falaiya-68lq1spo/deploy/vps/scripts/install-server.sh) |
| 健康检查脚本 | [healthcheck.sh](file:///workspace/falaiya-68lq1spo/deploy/vps/scripts/healthcheck.sh) |
| 环境变量模板 | [app.env.example](file:///workspace/falaiya-68lq1spo/deploy/vps/env/app.env.example) |
| 应用改动 | [next.config.ts](file:///workspace/falaiya-68lq1spo/web/next.config.ts)、[package.json](file:///workspace/falaiya-68lq1spo/web/package.json)、[health route](file:///workspace/falaiya-68lq1spo/web/app/api/health/route.ts)、[enquiry README](file:///workspace/falaiya-68lq1spo/web/services/enquiry/README.md) |

## 2. 决策 → 实现方式对照表

| 决策 | 实现方式 | 验证结果 |
| --- | --- | --- |
| **D01** 单域：`/`、`/ru/`、`/ar/` | Nginx 只服务 `www.flaiafood.com`；apex 301 到 www；未新增子域；中间件未改 | 84 条内容 URL 全部 200；`/ru`、`/ar` 正常 |
| **D02** 干净路径、`/en` 301、无 `.html` | Nginx 不做路径重写；`middleware.ts` 未改；仅新增 `/api/health` 运维接口（middleware 排除 `/api`） | `test:routes`：84 URL、4 条 301、7 个 404 通过 |
| **D03** 阿语 RTL、缺失译文 404 | 未改 i18n、内容或 404 逻辑 | 404 用例断言 `lang="ar"`、`dir="rtl"`、noindex 通过 |
| **D04** 品牌 Flaia / 公司全称 / 邮箱 | 未改品牌、邮件模板、配置默认值 | 改动文件不含品牌文案；询盘模板测试未改 |
| **D05–D08** 内容基线、译稿、数据、图片 | 未写 CMS、未改内容 JSON、未替换图片 | 构建从 Sanity `r6l7lo43/production` 读取，0 条 fallback 警告 |
| **D09** Next.js + TS + Tailwind + SSG/ISR + VPS/Nginx/Node/CF | `output:'standalone'`、`outputFileTracingRoot` 指向仓库根、`compress:false`；systemd 模板；Nginx 反代；Cloudflare 前置 | `tsc`、`build` 通过；standalone 复制到 `/tmp` 可启动；Nginx `-t` 通过 |
| **D10** 保留 site.css/DOM/类名，Tailwind 不加载 preflight | 未改任何 CSS、组件、模板、类名 | 84 URL 的 body DOM 与改动前构建逐字一致 |
| **D11** Sanity 文档级 i18n / productFamily | 未改 schema、查询、渲染 | 构建成功，84 页来自现有 Sanity 数据 |
| **D12** Sanity 项目归属与角色 | 未改；仅文档写明所需 Token/权限 | 无需变更 |
| **D13** Presentation + Draft Mode | 未改；保留 `SANITY_PREVIEW_SECRET` / `SANITY_READ_TOKEN` 变量 | 环境变量模板已列 |
| **D14** `/api/enquiry` + zod + 限流 + 蜜罐 + 错误态 | 业务代码未改；Nginx 透传经校验的 `CF-Connecting-IP`；Node runtime 不变 | `test:enquiry` 9 类状态全部通过 |
| **D15** 本期不引入分析/Cookie | 未新增任何第三方脚本或 Cookie | 无新增依赖 |
| **D16** 保留上一版产物，Nginx 可切流回滚 | 不可变 `releases/<id>`；blue/green 两套 systemd；`upstream.conf` 原子切换；旧色保持运行 | 脚本语法通过；回滚逻辑为纯 Nginx 切流，无需重建 |
| **D17** 视觉回归 | 未改视觉；以改动前/后构建做 84 URL DOM/head 对比 | 84/84 一致；420 张截图套件未重跑（见第 5 节） |
| **D18** 84 个内容页 + 404，干净路径 | 路由未改；Nginx 不拦截 | `test:routes` 明确输出 84 内容 URL + 7 个 404 |
| **D19** FALAIYA 横版 Logo / favicon | 未改 public 资源与 favicon 引用 | 无改动 |
| **D20** 语言切换器胶囊按钮 | 未改组件、样式、DOM | DOM 对比覆盖页头，84/84 一致 |

## 3. 验证记录

### 3.1 类型与构建

```text
npx tsc --noEmit            exit 0
npm run build               exit 0
静态生成                    88 个页面（84 内容页 + robots/sitemap/404 等）
Sanity fallback 警告         0
standalone 体积              约 78 MB（含 node_modules）
standalone 入口              .next/standalone/web/server.js
```

最终构建命令：

```bash
NODE_OPTIONS=--use-env-proxy \
SANITY_PROJECT_ID=r6l7lo43 SANITY_DATASET=production \
NEXT_PUBLIC_SANITY_PROJECT_ID=r6l7lo43 NEXT_PUBLIC_SANITY_DATASET=production \
NEXT_PUBLIC_SITE_URL=https://www.flaiafood.com \
npm run build
```

### 3.2 路由

```text
Route checks passed: 84 content URLs, 4 redirects, 7 localized 404 cases.
```

覆盖：

- `/`、`/ru`、`/ar` 及 28 个内容路径 × 3 语种；
- `/en`、`/en/products`、`/en/products/gms`、`/en/contact?product=gms` 301；
- 7 个本地化 404（含阿语 RTL、带点号 slug）。

### 3.3 询盘接口

```text
Enquiry checks passed: 200, 400, 403, 413, 415, 429, 502, 503 production-mock guard, OPTIONS.
```

测试拓扑：

- `3100`：standalone 生产 + `ENQUIRY_MAIL_PROVIDER=mock` → 验证生产 503 防护；
- `3101`：standalone 生产 + 无 Resend Key → 验证 502 兜底与 `reference`；
- `3102`：dev + mock → 验证 200 成功、400/403/413/415/429/OPTIONS。

> 真实 Resend 发信仍需密钥就绪后按手册第 5 节做一次线上冒烟。

### 3.4 ISR `revalidate = 300`

```text
初始：        x-nextjs-cache: HIT
305 秒后：    x-nextjs-cache: STALE
后台再生后：  x-nextjs-cache: HIT
Cache-Control: s-maxage=300, stale-while-revalidate=31535700
```

- `prerender-manifest.json` 中内容页 `initialRevalidateSeconds` 为 `300`；
- Next 16 实际写入 `.next/server/route-cache`；发布脚本把该目录与 `.next/cache` 分别软链到
  `/var/lib/flaia/isr-cache/<color>/{route-cache,cache}`；
- 跑完 84 路由后 `route-cache` 生成 504 个文件；重启进程后再次请求仍为 `HIT`，缓存未丢。

### 3.5 DOM / 视觉

- 以 `origin/feat/language-switcher-pill`（改动前）和当前工作区分别构建；
- 对 84 个内容 URL 比较 `title`、`canonical`、全部 `hreflang` 与 `<body>` DOM（排除 script）；
- 结果：`DOM compare passed: 84 URLs have identical title/canonical/hreflang and body HTML (scripts excluded).`

未重跑 420 张截图像素套件：本环境 Playwright Chromium 下载在 0% 停滞，无法启动浏览器。上一轮
`LOCAL-ACCEPTANCE-REPORT.md` 的 420 例基线仍然有效；本次没有任何 CSS/组件/模板改动，DOM 逐字一致，
因此判定 D10/D17 未退化。上线前可在有浏览器的环境补跑 `npm run test:visual`。

### 3.6 Nginx / systemd / 脚本

- Nginx 配置用 nginx 1.26.3 `nginx -t` 校验通过；仅有 `listen ... http2` 在新版本的弃用警告，
  Ubuntu 24.04 的 Nginx 1.24 使用该语法，不影响运行。
- 5 个 shell 脚本 `bash -n` 全部通过。
- `systemd-analyze verify` 仅提示安装路径尚不存在（`/usr/local/lib/flaia/run-instance.sh`、
  `/usr/local/bin/flaia-health`），单元语法本身通过。
- 未在真实 VPS 执行：无服务器凭据，systemd、Nginx reload、证书、Cloudflare、Resend 均未实际落地。

## 4. 结论：自托管单机后，询盘内存限流是否够用？

**够用，不需要 Redis。**

原因：

- 单机同一时刻只有一个活跃 Node 进程接收新请求；进程内固定窗口限流实际上就是全局限流。
- 蓝绿发布时旧颜色只保留已建立连接和回滚能力，不再接收新的 Nginx 请求；切换窗口内两进程各自计数，
  理论上限约为 `2 × ENQUIRY_RATE_LIMIT_MAX`，对内容站可接受。
- 限流键使用 Nginx 校验后的 `CF-Connecting-IP`（回写为 `$remote_addr`），不会被直连伪造。

边界（不需要现在开发）：

- 进程重启/发布后计数清零；
- 若未来扩到多台源站或多实例同时接流量，才需要 Redis/Upstash 等共享存储；
- 若需要跨重启的严格配额，也需要外部存储。

## 5. 未完成 / 需真实环境执行

| 项 | 状态 | 说明 |
| --- | --- | --- |
| 真实 VPS 初始化 | 未执行 | 无服务器凭据；按 `deploy/vps/README.md` 第 3 节执行 |
| Cloudflare DNS/代理/证书 | 未执行 | 需在 Cloudflare 面板配置 Full (strict)、Origin Certificate、橙色云 |
| 安全组/防火墙限制 CF 段 | 未执行 | 需云控制台配置；否则 `CF-Connecting-IP` 仍可能被直连伪造 |
| Resend 真实发信 | 未验证 | 需 `RESEND_API_KEY` 与 `flaiafood.com` 验证 |
| Nginx brotli | 视系统 | 模块缺失时自动退化为 gzip；安装 `libnginx-mod-brotli` 后启用 |
| 420 张视觉截图 | 未重跑 | 浏览器下载不可用；以 84 URL DOM 逐字对比替代 |
| 真实回滚演练 | 未执行 | 脚本逻辑已就绪；首次上线后建议演练一次 `rollback.sh` |
| Git 提交/推送 | 未执行 | 按团队规则，未在未授权情况下提交或推送 |

## 6. 上线最短路径

1. 购买 4 vCPU / 8 GiB、100 GB 盘、5 Mbps 的香港/新加坡 VPS，Ubuntu 24.04。
2. `sudo deploy/vps/scripts/install-server.sh`。
3. 放 Cloudflare Origin Certificate，填 `/srv/flaia/shared/app.env`，配 GitHub 只读 Deploy Key。
4. 安装 `deploy.sh` / `rollback.sh`，执行首次发布。
5. Cloudflare 开橙色云、Full (strict)、Always HTTPS；安全组 80/443 只放 Cloudflare 段。
6. 按第 3 节命令复验健康、路由、询盘、ISR 与回滚。
