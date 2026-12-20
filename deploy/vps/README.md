# Flaia VPS 自托管部署手册（D09 / D16，v6）

本目录把原 Vercel 方案替换为「云厂商海外节点 VPS + Nginx 反向代理 + Node 常驻进程 + Cloudflare DNS/CDN」。
页面视觉、DOM、路由、内容与 CMS 均未改动。

- 应用目录：`web/`
- 生产分支：`main`（可用 `DEPLOY_REF` 临时指定其他分支）
- 站点：`https://www.flaiafood.com`，`https://flaiafood.com` 301 到 www
- Node 版本：22 LTS（与本地验收一致）
- 构建产物：Next.js `output: 'standalone'`

## 1. 架构

```
访客
  │  HTTPS（Cloudflare 边缘证书）
  ▼
Cloudflare（DNS + CDN + WAF；SSL/TLS = Full (strict)）
  │  HTTPS（Cloudflare Origin Certificate）
  ▼
Nginx :443（HTTP/2、gzip/brotli、安全头、CF 真实 IP、静态长缓存）
  │  HTTP/1.1 keepalive，127.0.0.1:3000 或 :3001
  ├── flaia@blue  → /srv/flaia/blue  → releases/<id>/app/web/server.js  (PORT=3000)
  └── flaia@green → /srv/flaia/green → releases/<id>/app/web/server.js  (PORT=3001)

/srv/flaia/releases/<UTC 时间>-<git sha>/   不可变发布产物
/srv/flaia/shared/app.env                   运行时环境变量（0600/0640）
/srv/flaia/shared/active                    当前蓝绿颜色
/var/lib/flaia/isr-cache/{blue,green}/      ISR 持久缓存（独立）
```

蓝绿两套 Node 进程始终各自指向一个发布目录。发布时先启动非活跃色并做健康检查，再切换
`/etc/nginx/flaia/upstream.conf` 并 `nginx -s reload`；旧色继续运行，回滚只切 Nginx，不重建、不重启。

## 2. 文件清单

| 文件 | 用途 |
| --- | --- |
| `nginx/flaiafood.conf` | 主站 Nginx 配置（HTTP→HTTPS、apex→www、反代、缓存、压缩、超时） |
| `nginx/real-ip.conf` | Cloudflare 官方 IP 段 + `CF-Connecting-IP` 真实访客 IP |
| `nginx/security-headers.conf` | HSTS、nosniff、Referrer-Policy、Permissions-Policy、X-Frame-Options |
| `nginx/tls.conf` | Cloudflare Origin Certificate 与 TLS 1.2/1.3 |
| `nginx/brotli.conf` | brotli 压缩；模块缺失时由安装脚本替换为注释桩 |
| `nginx/upstream-blue.conf` / `upstream-green.conf` | 两条上游端口，发布脚本切换 |
| `nginx/logrotate-flaia.conf` | Nginx 访问/错误日志轮转 |
| `systemd/flaia@.service` | Node 常驻模板单元（blue/green 两个实例） |
| `systemd/flaia-health.service` / `.timer` | 每 2 分钟健康检查 |
| `systemd/journald-flaia.conf` | journald 容量与速率限制 |
| `scripts/install-server.sh` | 一次性初始化 VPS |
| `scripts/run-instance.sh` | systemd 启动包装：端口、颜色、缓存目录、release 号 |
| `scripts/deploy.sh` | 一条命令构建 + 发布 + 切流 |
| `scripts/rollback.sh` | 一条命令切回上一版 |
| `scripts/healthcheck.sh` | 健康检查/磁盘检查 |
| `env/app.env.example` | 环境变量模板 |

## 3. 一次性初始化（新服务器）

系统：Ubuntu 24.04 LTS，root 或可 sudo 用户。

```bash
# 1. 以团队部署用户登录，克隆仓库到一个临时目录
git clone git@github.com:taobes/falaiya.git /tmp/falaiya-bootstrap
cd /tmp/falaiya-bootstrap

# 2. 安装 Nginx、systemd 单元、目录、服务用户、日志轮转
sudo deploy/vps/scripts/install-server.sh

# 3. 放入 Cloudflare Origin Certificate（脚本会先放 30 天自签占位）
sudo install -m 0644 origin.pem /etc/ssl/flaia/origin.pem
sudo install -m 0600 origin.key /etc/ssl/flaia/origin.key
sudo nginx -t && sudo systemctl reload nginx

# 4. 填写运行时环境变量
sudo editor /srv/flaia/shared/app.env

# 5. 为 flaia 用户配置 GitHub 只读 Deploy Key，然后建裸仓库缓存
sudo -u flaia ssh-keygen -t ed25519 -N '' -f /var/lib/flaia/.ssh/id_ed25519
sudo -u flaia cat /var/lib/flaia/.ssh/id_ed25519.pub
# 把公钥加到 GitHub 仓库 Settings → Deploy keys（只读）
sudo -u flaia git clone --bare git@github.com:taobes/falaiya.git /srv/flaia/shared/repo.git

# 6. 安装发布/回滚脚本
sudo install -m 0755 deploy/vps/scripts/deploy.sh /srv/flaia/shared/deploy.sh
sudo install -m 0755 deploy/vps/scripts/rollback.sh /srv/flaia/shared/rollback.sh

# 7. 首次发布
sudo /srv/flaia/shared/deploy.sh
```

## 4. 日常发布

```bash
sudo /srv/flaia/shared/deploy.sh
```

可选环境变量：

```bash
sudo DEPLOY_REF=feat/language-switcher-pill /srv/flaia/shared/deploy.sh
sudo KEEP_RELEASES=8 HEALTH_TIMEOUT=90 /srv/flaia/shared/deploy.sh
sudo SKIP_EXTERNAL_CHECK=1 /srv/flaia/shared/deploy.sh   # DNS/CF 尚未就绪时
```

脚本执行顺序：

1. `flock` 防并发；读取 `app.env`。
2. 从 `/srv/flaia/shared/repo.git` 取指定 ref，解出源码到 `/srv/flaia/build/`。
3. 以 `flaia` 用户 `npm ci` + `npm run build`（构建堆默认 3072 MB）。
4. 复制 `.next/standalone`，补 `public/` 与 `.next/static/`，删除构建期 `.env*` 副本。
5. 把 `.next/server/route-cache` 与 `.next/cache` 指向 `/var/lib/flaia/isr-cache/<非活跃色>/{route-cache,cache}`，写入 `RELEASE`。
6. 启动非活跃色，轮询 `/api/health`。
7. `nginx -t` 后原子替换 upstream 并 reload；更新 `active`。
8. 外部 `https://www.flaiafood.com/api/health` 检查（失败只告警，源站已健康）。
9. 保留最近 5 个发布 + 蓝绿当前引用的发布。

## 5. 回滚（D16）

```bash
sudo /srv/flaia/shared/rollback.sh
```

- 目标色通常仍在运行，切换 upstream 后 `nginx -s reload`，秒级生效。
- 若服务器重启过，目标色未运行，脚本会先从上一版发布目录启动并健康检查。
- 回滚不重建、不重新安装依赖，也不依赖 GitHub。

## 6. 为什么选 systemd（而不是 PM2）

- 系统自带，不需要全局安装 PM2 或额外守护进程；PM2 自身也要被 systemd 守护，等于两层。
- `flaia@.service` 模板天然支持 blue/green 两实例；`systemctl restart flaia@green` 语义清晰。
- journald 统一收日志，配合 `SystemMaxUse` 自动限容；PM2 还要另配 `pm2-logrotate`。
- cgroup 可直接限制 `MemoryHigh/MemoryMax`，一个实例失控不会拖垮另一个和 Nginx。
- 开机自启、失败重启、`systemctl status`、`journalctl` 都是标准运维路径。

## 7. 为什么选服务器端脚本（而不是 GitHub Actions）

- 只有一台源站，构建/发布在同一个 Node 环境完成，产物不需要在 CI 与服务器之间传输。
- GitHub 侧不需要保存 SSH 私钥和服务器密钥；泄露面更小。
- GitHub 故障或 Actions 额度不足时仍可发布/回滚。
- 发布频率低（内容站），占用本机 CPU 构建可接受；8 GB 规格已覆盖“两实例 + 构建”峰值。
- 若未来改为 CI 构建，只需让 Actions 产出 `.next/standalone` 并上传，服务器脚本仍负责蓝绿切流，回滚逻辑不变。

## 8. 环境变量

模板：`env/app.env.example`，安装到 `/srv/flaia/shared/app.env`（`0640 root:flaia`）。

| 变量 | 必填 | 说明 |
| --- | --- | --- |
| `SANITY_PROJECT_ID` | 是 | `r6l7lo43` |
| `SANITY_DATASET` | 是 | `production` |
| `SANITY_API_VERSION` | 否 | 默认 `2026-12-17` |
| `NEXT_PUBLIC_SANITY_PROJECT_ID` | 是 | 构建期内联，必须与上同 |
| `NEXT_PUBLIC_SANITY_DATASET` | 是 | 构建期内联 |
| `SANITY_READ_TOKEN` | 预览/私有数据集 | Draft Mode / Presentation 用 |
| `SANITY_PREVIEW_SECRET` | 预览 | `/api/draft?secret=...` |
| `SANITY_WEBHOOK_SECRET` | 是（CMS 自动刷新） | `/api/revalidate` 校验 |
| `NEXT_PUBLIC_SITE_URL` | 是 | `https://www.flaiafood.com`，canonical/邮件链接 |
| `ENQUIRY_MAIL_PROVIDER` | 是 | 生产用 `resend` 或 `auto`；`mock` 在生产会返回 503 |
| `RESEND_API_KEY` | 是（真实发信） | Resend API Key |
| `ENQUIRY_FROM_EMAIL` | 否 | 必须是 Resend 已验证域名 |
| `ENQUIRY_TO_EMAIL` | 否 | 默认 `sales@flaiafood.com` |
| `ENQUIRY_SUPPORT_EMAIL` | 否 | 失败兜底展示 |
| `ENQUIRY_ALLOWED_ORIGINS` | 否 | 默认两个正式域名，逗号分隔 |
| `ENQUIRY_RATE_LIMIT_MAX` / `_WINDOW_SECONDS` | 否 | 默认 10 次 / 600 秒 |
| `ENQUIRY_MAX_BODY_BYTES` | 否 | 默认 32768 |
| `ENQUIRY_MAIL_MAX_ATTEMPTS` / `_RETRY_DELAY_MS` / `_TIMEOUT_MS` | 否 | 默认 3 / 400 / 8000 |

运行时由 `run-instance.sh` 注入、不要写进 `app.env`：

| 变量 | blue | green |
| --- | --- | --- |
| `PORT` | 3000 | 3001 |
| `FLAIA_COLOR` | blue | green |
| `FLAIA_CACHE_DIR` | `/var/lib/flaia/isr-cache/blue` | `/var/lib/flaia/isr-cache/green` |
| `FLAIA_RELEASE` | 读取 `/srv/flaia/<color>/RELEASE` | 同左 |

## 9. Nginx 配置要点

- **HTTP/2**：`listen 443 ssl http2`（Ubuntu 24.04 的 Nginx 1.24 语法；1.25+ 会提示改用 `http2 on`，不影响运行）。
- **压缩**：`next.config.ts` 设 `compress: false`，由 Nginx 统一压缩，避免双重压缩，并让 brotli 覆盖 HTML 与静态资源。brotli 模块缺失时自动退化为 gzip。
- **静态长缓存**：`/_next/static/` 一年 `immutable`；`/assets/` 30 天。HTML/API 不设 Nginx 缓存。
- **安全响应头**：HSTS、`X-Content-Type-Options`、`Referrer-Policy`、`Permissions-Policy`、`X-Frame-Options`；Nginx 隐藏 Next 同名头，避免重复。
- **Cloudflare 真实 IP**：`real_ip_header CF-Connecting-IP` + 官方 `set_real_ip_from` 段；随后把 `$remote_addr` 回写为 `CF-Connecting-IP`/`X-Real-IP`/`X-Forwarded-For`，避免直连伪造。询盘限流键优先读取 `cf-connecting-ip`。
- **上传与超时**：全局 `client_max_body_size 2m`；`/api/` 64k（应用自身 32 KB 契约限流仍先生效）；`proxy_read_timeout` 常规 60s，`/api/` 75s（覆盖 Resend 重试）；连接 5s、发送 30s。
- **上游 keepalive**：`proxy_http_version 1.1` + `Connection ""` + `keepalive 32`。
- **不缓存 HTML**：保证 ISR 的 `s-maxage=300` 与 Cloudflare 行为一致；不要在 Cloudflare 建 “Cache Everything” 规则。

修改后必须：

```bash
sudo nginx -t && sudo systemctl reload nginx
```

## 10. ISR 缓存与 `revalidate = 300`

- 所有内容页（`app/[locale]/{page,about,quality,products,applications,blog,contact,privacy,...}`）都声明 `revalidate = 300`。
- 构建产物中这些路由是 `● (SSG)`，`prerender-manifest.json` 的 `initialRevalidateSeconds` 为 `300`。
- standalone 运行时把 ISR 写入 `<server.js 所在目录>/.next/server/route-cache`（Next 16 的页面/路由缓存），
  `.next/cache` 用于其余数据/图片缓存。发布脚本把两者分别软链到
  `/var/lib/flaia/isr-cache/<color>/{route-cache,cache}`，因此**同一颜色的重启不会丢 ISR 缓存**。发布时新版本使用
  独立的新缓存目录（构建自带全量预渲染 HTML），旧颜色缓存保留在原目录用于回滚。
- 发布新版本时只清空“非活跃色”的缓存；新构建自带全量预渲染 HTML，首个请求仍是静态命中，随后按 300 秒后台再生，不会退化为每请求 SSR。
- 响应头可验证：

```bash
curl -sSI https://www.flaiafood.com/privacy | grep -Ei 'x-nextjs-cache|cache-control'
# x-nextjs-cache: HIT
# Cache-Control: s-maxage=300, stale-while-revalidate=31535700
```

- 到 300 秒后首个请求返回 `x-nextjs-cache: STALE` 并触发后台再生，随后恢复 `HIT`。
- Cloudflare 不要缓存 HTML。若确实要边缘缓存，Edge TTL 必须 ≤300 秒，并接受最多 300 秒的额外延迟；默认（仅缓存静态扩展名）最稳。

## 11. HTTPS 证书：Cloudflare Origin Certificate（选定）

**选择 Origin Certificate，不用 Let's Encrypt。**

理由：

- 源站只允许 Cloudflare 回源，证书只需 Cloudflare 信任；Origin CA 证书有效期长，不需要 certbot / DNS-01 插件 / 90 天续期任务。
- Cloudflare 代理开启时 HTTP-01 校验会经过边缘，配置更绕；DNS-01 需要保存 Cloudflare API Token，增加密钥面。
- Full (strict) + Origin Certificate 是 Cloudflare 官方推荐组合。

注意：

- Origin 证书不是公共 CA，浏览器不会直接信任；如果将来绕过 Cloudflare 直连源站，需要换成 Let's Encrypt 或商业证书。
- 证书到期前在 Cloudflare 面板重新签发，替换 `/etc/ssl/flaia/origin.{pem,key}` 后 `nginx -t && systemctl reload nginx`。
- 申请时同时包含 `flaiafood.com` 与 `*.flaiafood.com`（或至少 `www.flaiafood.com` 与 `flaiafood.com`），否则 apex→www 的 301 会因源站证书主机名不匹配触发 Cloudflare 526。
- 私钥权限 `0600 root:root`；不要把证书私钥提交到仓库。

## 12. Cloudflare 设置

1. DNS：`www` 与 `@` 都指向 VPS 公网 IP，开启橙色云（Proxied）。
2. SSL/TLS：`Full (strict)`；最低 TLS 1.2；开启 TLS 1.3、Always Use HTTPS、Automatic HTTPS Rewrites。
3. 源站防火墙：安全组/ufw 的 80/443 只允许 Cloudflare 官方 IP 段；SSH 只允许管理员固定 IP。这样 `CF-Connecting-IP` 才不可伪造。
4. 缓存：默认即可；**不要**给 HTML 建 “Cache Everything”。`/_next/static/*`、`/assets/*` 会按源站长缓存头命中边缘。
5. 发布后如曾对 HTML 建过缓存规则，Purge 对应 URL；否则无需清缓存。
6. WAF/速率限制可选；应用层 `/api/enquiry` 已有固定窗口限流，Cloudflare 规则不要改写其 JSON 错误体。

## 13. 监控、日志与磁盘

- **健康检查**：`GET /api/health` 返回 `{ok, release, color, uptimeSeconds, cache.writable}`。缓存不可写时返回 503，避免 ISR 静默失效。
- **systemd**：`flaia@blue` / `flaia@green` `Restart=always`、`MemoryMax=1G`；`systemctl status flaia@blue`。
- **定时检查**：`flaia-health.timer` 每 2 分钟运行 `/usr/local/bin/flaia-health`，检查进程、HTTP、ISR 缓存可写、根分区 ≥85%。
- **日志**：Node stdout/stderr → journald；`journald-flaia.conf` 限制 1 GB / 14 天；Nginx 日志由 logrotate 每日轮转保留 14 天；部署日志 `/var/log/flaia/deploy-YYYYMMDD.log` 每周轮转保留 8 份。
- **云监控**：开启厂商免费的主机监控（CPU、内存、磁盘、网络）并配置告警；外部可用 UptimeRobot 免费套餐 5 分钟探测 `https://www.flaiafood.com/api/health`。
- **磁盘**：发布目录保留 5 版 + 蓝绿引用；100 GB 盘足够。`du -sh /srv/flaia/releases/*`、`df -h`。
- **进程**：不要用 `kill -9`；`systemctl restart flaia@<color>` 会发送 SIGTERM，30 秒后强制结束。

## 14. 服务器规格与采购清单

### 14.1 推荐配置（香港 / 新加坡）

| 项目 | 阿里云 | 腾讯云 |
| --- | --- | --- |
| 地域 | 中国香港 / 新加坡 | 中国香港 / 新加坡 |
| 实例 | ECS `ecs.c7.xlarge`（4 vCPU / 8 GiB） | CVM `S5.LARGE8`（4 vCPU / 8 GiB） |
| 系统盘 | ESSD PL1 100 GB | SSD 云硬盘 100 GB |
| 带宽 | 5 Mbps 固定带宽 | 5 Mbps 固定带宽 |
| 操作系统 | Ubuntu 24.04 LTS 64 位 | Ubuntu 24.04 LTS 64 位 |
| 快照 | 每日 1 次，保留 7 天 | 每日 1 次，保留 7 天 |
| 监控 | 云监控（免费） | 云监控（免费） |
| 安全组 | 22 限管理员 IP；80/443 限 Cloudflare 段 | 同左 |

- 4 vCPU / 8 GiB 是“蓝绿两实例 + 本机构建”的舒适规格；最低 2 vCPU / 4 GiB 只建议在 CI 构建、单实例运行时使用。
- 构建峰值主要来自 Next.js 静态生成，建议保留 ≥2 GB 可用内存；脚本默认 `--max-old-space-size=3072`。
- 香港节点对中国团队与全球访问折中较好；新加坡更适合东南亚。两地域均无需 ICP 备案。
- 预算参考：约 USD 60–110/月（按上述配置与固定带宽，实际以云厂商报价为准；不含 Resend 等已有服务）。

### 14.2 带宽与流量估算

- 图片由 `cdn.sanity.io` 提供，**不经过源站**；源站只出 HTML、JS、CSS、字体和 API。
- 单页 HTML 约 35–70 KB；首访静态资源约 0.3–0.8 MB（压缩后），重复访问由 Cloudflare 边缘命中。
- 假设 5 万 pageview/月：
  - HTML：约 3 GB；
  - 静态资源回源（按 20% 未命中）：约 5–8 GB；
  - 询盘 API：可忽略；
  - 合计源站 <20 GB/月。
- 5 Mbps 固定带宽理论上限约 1.6 TB/月，余量充足；若按流量计费，选 1 TB 流量包即可，但要注意每月构建下载 npm 依赖约 0.2–0.5 GB/次。
- 若关闭 Cloudflare 代理（灰云）或给图片做源站代理，流量会上升一个数量级；保持橙色云和 Sanity CDN。

### 14.3 必须开通的项目

- 公网 IPv4（可选 IPv6）、固定带宽或流量包；
- 安全组 / 防火墙（22、80、443）；
- 云监控与告警（CPU、内存、磁盘、公网出入带宽）；
- 云盘快照 / 备份策略；
- VPC、密钥对登录、时间同步（默认即可）；
- Cloudflare 账号（DNS + 代理 + Origin Certificate）；
- Resend 账号与 `flaiafood.com` 域名验证（SPF/DKIM/DMARC）；
- Sanity 项目 `r6l7lo43` 的只读 Token / Webhook 权限；
- GitHub 仓库只读 Deploy Key。

### 14.4 买好后交给团队的凭据清单

| # | 凭据 | 交付形式 | 备注 |
| --- | --- | --- | --- |
| 1 | SSH 登录 | 每人独立公钥；私钥在密码管理器 | 禁用 root 密码登录与密码认证 |
| 2 | 服务器公网 IP / 主机名 | 密码管理器条目 | 含 22 端口限制说明 |
| 3 | 云控制台子账号 | 阿里云 RAM / 腾讯云 CAM，强制 MFA | 仅 ECS/CVM 只读、快照、监控；不给账单权限 |
| 4 | Cloudflare 账号 | 邀请为 Administrator（或 DNS+SSL 角色） | 开启 2FA；不要共享主账号密码 |
| 5 | Origin 证书与私钥 | 密码管理器文件条目 | `/etc/ssl/flaia/origin.pem` / `.key` |
| 6 | `app.env` 密钥 | 密码管理器 | Resend Key、Sanity Token、Preview/Webhook Secret |
| 7 | GitHub Deploy Key | 仓库 Settings → Deploy keys | 只读；私钥只放服务器 |
| 8 | 监控/告警接收人 | 邮件组或值班表 | 云监控 + UptimeRobot |
| 9 | 域名/DNS 权限 | Cloudflare 邀请 | 注册商账号不必交接 |

交接规则：只通过团队密码管理器传递；交接后轮换 Resend、Sanity、GitHub Deploy Key；不要在聊天、邮件、工单里粘贴明文。

## 15. 验收命令

```bash
# 类型与构建
cd web
npx tsc --noEmit

# 生产模式启动（standalone）
# 先补齐 standalone 默认不包含的 public/ 与 .next/static/
cp -a public .next/standalone/web/public
mkdir -p .next/standalone/web/.next
cp -a .next/static .next/standalone/web/.next/static
cd .next/standalone/web
PORT=3100 HOSTNAME=localhost FLAIA_CACHE_DIR=/tmp/flaia-cache \
  ENQUIRY_MAIL_PROVIDER=mock node --dns-result-order=ipv4first server.js

# 84 条内容路由 + 4 条 /en 301 + 7 个本地化 404
BASE_URL=http://127.0.0.1:3100 npm run test:routes

# 询盘接口（200/400/403/413/415/429/502/503/OPTIONS）
BASE_URL=http://127.0.0.1:3102 \
PROD_MOCK_BASE_URL=http://127.0.0.1:3100 \
MAIL_FAIL_BASE_URL=http://127.0.0.1:3101 \
npm run test:enquiry
```

## 16. 故障排查

| 现象 | 排查 |
| --- | --- |
| `502 Bad Gateway` | `systemctl status flaia@<color>`；`journalctl -u flaia@<color> -n 100`；确认端口 3000/3001 在听 |
| 根路径 301 到自身 / `/en` 循环 | 必须用 `run-instance.sh` 启动（`HOSTNAME=localhost` + `--dns-result-order=ipv4first`）；不要手工 `HOSTNAME=127.0.0.1` |
| ISR 每次请求都渲染 | `/api/health` 的 `cache.writable` 是否为 true；`.next/server/route-cache` 与 `.next/cache` 软链是否指向 `/var/lib/flaia/isr-cache/<color>/{route-cache,cache}`；磁盘是否满 |
| 询盘 403 `ORIGIN_NOT_ALLOWED` | 把当前域名加入 `ENQUIRY_ALLOWED_ORIGINS` 并重启 |
| 询盘 429 | 应用层固定窗口限流；等待 `Retry-After`，不要在前端绕过 |
| 询盘 503 `SERVICE_UNAVAILABLE` | 生产环境仍设了 `ENQUIRY_MAIL_PROVIDER=mock`；改为 `resend`/`auto` |
| 询盘 502 `MAIL_DELIVERY_FAILED` | Resend Key/域名验证/额度；日志含兜底 `reference`，线索已记录 |
| Cloudflare 526 | 源站证书不是 Origin Certificate，或证书/私钥不匹配；重装并 `nginx -t` |
| `nginx -t` 报 brotli 未知指令 | 安装 `libnginx-mod-brotli`，或确认 `/etc/nginx/flaia/brotli.conf` 是注释桩 |
| 磁盘增长 | `du -sh /srv/flaia/releases/* /var/lib/flaia/isr-cache/*`；减少 `KEEP_RELEASES` |

## 17. 已知限制

- 蓝绿切换期间两个 Node 进程同时存在，内存约为单实例 2 倍；8 GB 规格下正常，2 GB/4 GB 机器不建议同时常驻。
- 发布构建在本机进行，会占用 CPU/内存；低配机建议改成 CI 构建 + 上传产物。
- 单机源站仍是单点；云厂商快照负责灾难恢复，切流回滚只能处理应用版本问题。
- 询盘限流是进程内内存（详见交付报告结论）；单活跃实例足够，多源站实例才需要 Redis。
- 本目录脚本未在真实云主机执行过（无凭据）；Nginx 语法、systemd 单元、脚本语法已在本地校验，首次上线请按第 3 节逐项执行并保留 `nginx -t` 输出。
