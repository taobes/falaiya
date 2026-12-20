# `@flaia/enquiry-api` — 询盘接口独立包

可移植的 `POST /api/enquiry` handler：请求校验、来源校验、限流、蜜罐审计、邮件通知（Resend / mock）、失败兜底。
不依赖 Next.js，核心使用 Web Fetch API（`Request` → `Response`），可直接挂到 Next.js App Router、Vercel Functions、Hono；限流键使用 `node:net` 校验 IP，因此要求 Node runtime（不再支持 Edge/Workers）。

- 接口契约：[CONTRACT.md](./CONTRACT.md)
- 入口：`src/index.ts`
- 测试：`test/*.test.ts`

## 1. 目录

```
services/enquiry/
├── package.json          # 独立包，自带依赖与脚本
├── tsconfig.json
├── vitest.config.ts
├── .env.example
├── CONTRACT.md           # 请求/响应契约、错误码、防滥用行为
├── README.md             # 本文件：接入与部署
├── src/
│   ├── contract.ts       # 枚举、错误码、响应类型、契约版本
│   ├── schema.ts         # zod 校验、空串归一化、蜜罐判定
│   ├── rate-limit.ts     # 固定窗口限流 + 内存 store（可替换）
│   ├── handler.ts        # createEnquiryHandler：编排 + 错误映射
│   ├── config.ts         # 环境变量 → 配置
│   ├── logger.ts         # 结构化 JSON 日志（不含 PII）
│   ├── next-route.ts     # Next.js App Router 适配（POST/OPTIONS）
│   ├── index.ts          # 公共导出
│   └── mail/
│       ├── types.ts      # Mailer / LeadSink 接口、错误类型
│       ├── resend.ts     # Resend HTTP adapter（重试 + 超时）
│       ├── mock.ts       # 默认 mock、未配置时的显式失败
│       ├── templates.ts  # 英文通知邮件（D04 品牌信息）
│       └── index.ts      # createMailer：按环境选择实现
└── test/                 # 61 个单元测试
```

## 2. 本地运行

```bash
cd services/enquiry
npm install
npm test          # vitest run
npm run typecheck # tsc --noEmit
```

无 `RESEND_API_KEY` 时默认使用 `MockMailer`：不发信，`mailer.sent` 可在测试中断言。

## 3. 环境变量

| 变量 | 必填 | 默认值 | 说明 |
|---|---|---|---|
| `RESEND_API_KEY` | 生产必填 | — | Resend API Key；缺失时非生产用 mock，生产用「未配置」信箱（返回 502，不伪造成功） |
| `ENQUIRY_MAIL_PROVIDER` | 否 | `auto` | `auto` / `resend` / `mock`；账号未就绪时设 `mock` |
| `ENQUIRY_FROM_EMAIL` | 否 | `Flaia Website <no-reply@flaiafood.com>` | 发件人；域名须在 Resend 验证 |
| `ENQUIRY_TO_EMAIL` | 否 | `sales@flaiafood.com` | 询盘收件地址（内部） |
| `ENQUIRY_SUPPORT_EMAIL` | 否 | `sales@flaiafood.com` | 失败兜底时展示给客户的邮箱 |
| `ENQUIRY_RATE_LIMIT_MAX` | 否 | `10` | 单 IP 窗口内最大请求数 |
| `ENQUIRY_RATE_LIMIT_WINDOW_SECONDS` | 否 | `600` | 限流窗口（秒） |
| `ENQUIRY_MAX_BODY_BYTES` | 否 | `32768` | 请求体上限 |
| `ENQUIRY_ALLOWED_ORIGINS` | 否 | `https://www.flaiafood.com,https://flaiafood.com` | 允许提交的浏览器 Origin，逗号分隔；无 Origin 的 curl/服务端请求保持可用 |
| `ENQUIRY_MAIL_MAX_ATTEMPTS` | 否 | `3` | 含首次的总尝试次数 |
| `ENQUIRY_MAIL_RETRY_DELAY_MS` | 否 | `400` | 首次重试间隔，随后指数退避 |
| `ENQUIRY_MAIL_TIMEOUT_MS` | 否 | `8000` | 单次请求超时 |

> 密钥只走环境变量，仓库内不出现真实值；`.env.example` 仅列占位。

## 4. 前端接入（Next.js App Router，D09）

### 4.1 挂载路由

在 `web/` 内新建（**本任务不创建，避免越界修改前端**）：

```ts
// web/app/api/enquiry/route.ts
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export { POST, OPTIONS } from "../../../../services/enquiry/src/next-route";
```

Next.js 只从路由文件本身读取 `runtime` / `dynamic`，因此这两项必须在 `route.ts` 里声明，不要指望从包内 re-export 生效。

若 `web/` 把 `services/enquiry` 以包名引用（例如 workspace 或 `file:` 依赖），改为：

```ts
export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export { POST, OPTIONS } from "@flaia/enquiry-api/next";
```

也可以不依赖适配文件，自行注入实例，便于替换限流存储或日志：

```ts
// web/app/api/enquiry/route.ts
import { createEnquiryHandler, loadConfigFromEnv } from "../../../../services/enquiry/src/index";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const handler = createEnquiryHandler({ config: loadConfigFromEnv(process.env) });
export const POST = (request: Request) => handler(request);
```

### 4.2 表单提交

参考站表单字段（`name`、`email`、`company`、`country`、`product`、`request`、`application`、`quantity`、`message`、`consent`）直接映射为 JSON；额外加一个隐藏蜜罐 `website`。

```tsx
const payload = {
  name,
  email,
  message,
  consent,
  company: company || undefined,
  country: country || undefined,
  product: product || undefined,     // 枚举值，见 CONTRACT.md
  request: request || undefined,     // quotation | documents | sample | guidance
  application: application || undefined,
  quantity: quantity || undefined,
  website: honeypot,                 // 必须为空字符串；有值即被判定为机器人
};

const response = await fetch("/api/enquiry", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(payload),
});
const result = await response.json();

if (response.ok && result.ok) {
  // 成功态：显示 result.data.id；status === "accepted" 无需特殊提示
} else if (result.error.code === "VALIDATION_ERROR") {
  // 按 result.error.fields[].field 逐字段显示 message
} else if (result.error.code === "ORIGIN_NOT_ALLOWED") {
  // 部署域名不在 ENQUIRY_ALLOWED_ORIGINS；属配置问题，需运维处理
} else if (result.error.code === "RATE_LIMITED") {
  // 用 result.error.retryAfterSeconds 做倒计时；保留用户输入
} else if (result.error.code === "MAIL_DELIVERY_FAILED") {
  // 展示兜底邮箱 + result.error.reference（线索已落日志）
} else {
  // 通用错误 + 兜底邮箱
}
```

要点：

- 只接受 `application/json`；用 `FormData` 提交会被 415 拒绝，需显式序列化。
- 可选字段可以传 `undefined` 或 `""`，服务端会把空串当作未填。
- 顶层出现契约外字段会被 400 拒绝；新增字段必须先改 `src/contract.ts` + 本包文档。
- 单行字段（姓名、邮箱、公司、国家、数量）不得包含换行或 NUL，否则 400；正文 `message` 允许多行。
- 蜜罐命中仍返回 `200`（`status: "accepted"`），服务端不发信、只写脱敏审计；前端按成功处理即可。
- 提交失败时不要清空表单，429 需禁用按钮并显示剩余秒数。
- `website` 蜜罐必须留空，且不要改名。隐藏方式：用 CSS 移出视口（不要用 `display:none`），并加 `tabIndex={-1}` 和 `autoComplete="off"`，降低浏览器/密码管理器自动填充触发误判的概率。

### 4.3 来源校验（Origin）

- 浏览器提交会自动带 `Origin`；handler 只允许 `ENQUIRY_ALLOWED_ORIGINS` 中的值，其余返回 `403 ORIGIN_NOT_ALLOWED`。
- 不带 `Origin` 的请求（curl、Postman、服务端调用、单元测试）保持可用，便于联调与冒烟。
- 新增预览/灰度域名时必须同步加入 `ENQUIRY_ALLOWED_ORIGINS`（逗号分隔，大小写与末尾斜杠会被归一化）。
- handler 仍不返回 CORS 头：跨域浏览器请求不会被放行，跨站 JSON 提交需要先通过预检，因此不额外引入 CSRF token。

## 5. 部署（自托管 VPS + Nginx + Cloudflare，D09/D16）

1. 在 `/srv/flaia/shared/app.env` 配置第 3 节变量（模板见 `deploy/vps/env/app.env.example`）；先设 `ENQUIRY_MAIL_PROVIDER=mock` 完成前后端联调，生产发信前改成 `resend`。
2. Resend 账号就绪后：
   - 在 Resend 添加域名 `flaiafood.com`，按提示在 Cloudflare 添加 SPF/DKIM（及可选 DMARC）记录；
   - 验证通过后设置 `RESEND_API_KEY`、`ENQUIRY_MAIL_PROVIDER=resend`（或删除该变量走 `auto`）；
   - 发一封真实询盘验证收件、`Reply-To`、退信。
3. `web/app/api/enquiry/route.ts` 必须使用 Node runtime（`export const runtime = "nodejs"`）：限流键使用 `node:net` 的 `isIP` 做校验，因此核心包不再兼容 Edge runtime。
4. **构建上下文**：standalone 产物需要仓库根下的 `services/`。`web/next.config.ts` 已设 `outputFileTracingRoot` 指向仓库根，`deploy/vps/scripts/deploy.sh` 从仓库根解出源码并在 `web/` 构建，不需要 Vercel Root Directory 配置。
5. 上线后通过 journald 检查事件：`journalctl -u flaia@blue -f` / `flaia@green`，关注 `enquiry.sent`、`enquiry.validation_failed`、`enquiry.origin_blocked`、`enquiry.rate_limited`、`enquiry.honeypot_triggered`、`enquiry.mail_failed`、`enquiry.fallback`。
6. 发布与回滚见 `deploy/vps/README.md`：蓝绿两实例 + Nginx upstream 切换，保留上一版产物（D16）。

## 6. 测试覆盖

```bash
npm test
```

| 测试文件 | 覆盖点 |
|---|---|
| `test/schema.test.ts` | 必填/长度/枚举/未知字段/空串归一化/邮箱规范化/同意勾选/CRLF 与 NUL 拒绝 |
| `test/handler.test.ts` | 成功、405/415/400/403/413/429、Origin 允许与拒绝、XFF 末跳与 cf-connecting-ip、非法 IP 共桶、蜜罐审计、502 兜底与 `reference`、500 |
| `test/rate-limit.test.ts` | 窗口内限额、重置、IP 头优先级与非法值归入 `unknown` |
| `test/resend.test.ts` | 请求体与鉴权头、5xx 重试、非重试 4xx、重试耗尽、网络错误、超时中断 |
| `test/templates.test.ts` | D04 品牌与邮箱、字段标签、HTML 转义、主题 CRLF/NUL 清洗、`Reply-To`、缺省值 |
| `test/config.test.ts` | 默认值、环境变量覆盖（含 `ENQUIRY_ALLOWED_ORIGINS`）、生产缺密钥不伪造成功 |

## 7. 已知缺口 / 待决项

| 项 | 状态 | 说明 |
|---|---|---|
| Resend 真实发信 | 未验证 | 账号与 `flaiafood.com` 域名验证未就绪；当前默认 mock，代码与重试已就绪 |
| 全局限流 | 单机足够 | 默认进程内内存；单机单活跃实例下即为全局限流，不需要 Redis。仅多源站实例或跨重启严格限流时才需 Redis/Upstash |
| Cloudflare Turnstile | 未实现 | D14 仅要求 zod + 限流 + 蜜罐；如需叠加验证码需前端密钥与契约扩展 |
| 自动回复邮件 | 未实现 | 任务范围外；可在 `handler.ts` 成功分支追加第二个 `mailer.send` |
| SMTP 通道 | 未实现 | 本期只做 Resend；`Mailer` 接口可直接加 SMTP 实现 |
| 隐私政策文案改写 | 未完成 | 属 `web/` 与法务范围，本任务禁止修改前端；接口已强制 `consent === true` |
| 兜底日志留存策略 | 待定 | 兜底日志含个人数据，留存期需与隐私政策一致并做法务确认（D15 之后统一审阅） |
| 蜜罐误伤率 | 未验证 | 已写脱敏审计（哈希 + 字段长度）便于复盘，但 `website` 字段仍可能被自动填充；需上线后观察 |
| Edge runtime | 不支持 | 限流键改用 `node:net` 的 `isIP` 后，核心包要求 Node runtime；`next-route.ts` 已按 Node 设计 |
| E2E 测试 | 未实现 | 单元测试覆盖 handler 全分支；真实 HTTP + Resend 的冒烟需在密钥就绪后补 |

## 8. 决策对照（D04 / D09 / D14）

| 决策 | 实现位置 | 验证结果 |
|---|---|---|
| D04 品牌 Flaia、公司全称、`sales@flaiafood.com` | `src/mail/templates.ts`（`BRAND`、邮件 HTML/文本页脚）、`src/config.ts`（默认收件/兜底邮箱、默认发件人）、`src/next-route.ts` | `test/templates.test.ts` 断言品牌、公司全称、邮箱、电话与地址，且不含 `FALAIYA`；`test/config.test.ts` 断言默认值 |
| D09 Next.js App Router + TS，自托管 VPS + Nginx | `src/handler.ts`（Fetch API）、`src/next-route.ts`（`POST`/`OPTIONS`）、`src/rate-limit.ts`（`node:net`，要求 Node runtime）、README §4–§5、`deploy/vps/` | `npm run typecheck` 通过；61 个测试通过；standalone + `test:enquiry` 通过；部署步骤已写入 `deploy/vps/README.md` |
| D14 `/api/enquiry` + Resend/SMTP + zod + 限流 + 蜜罐 + 错误态 | `src/handler.ts`、`src/schema.ts`、`src/rate-limit.ts`、`src/audit.ts`、`src/mail/resend.ts`、`src/mail/mock.ts`、`src/contract.ts`、`CONTRACT.md` | 测试覆盖成功、400/403/405/413/415/429/502/500、Origin 允许列表、真实 IP 优先级、蜜罐审计、CRLF/NUL 拒绝、重试与兜底；SMTP 与隐私政策两项另见缺口表 |
