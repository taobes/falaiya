# `/api/enquiry` 接口契约 v1.0

- 契约版本：`1.0`（响应头 `X-Enquiry-Contract`；变更需同步 `src/contract.ts` 的 `CONTRACT_VERSION` 与本文件）
- 方法：`POST`（`OPTIONS` 返回 204）
- 请求：`Content-Type: application/json; charset=utf-8`
- 响应：`application/json; charset=utf-8`，`Cache-Control: no-store`
- 实现：`src/handler.ts`（纯 Fetch API，无框架依赖）

## 1. 请求字段

顶层字段严格匹配：出现未定义字段时返回 `400 VALIDATION_ERROR`（`field: "_root"`），避免前端拼写错误被静默忽略。

| 字段 | 类型 | 必填 | 约束 | 说明 |
|---|---|---|---|---|
| `name` | string | 是 | trim 后 1–120 | 联系人姓名 |
| `email` | string | 是 | 合法邮箱，≤180；服务端 trim + 小写 | 回复地址，同时作为邮件 `Reply-To` |
| `message` | string | 是 | trim 后 10–5000 | 询盘正文 |
| `consent` | boolean | 是 | 必须为 `true` | 隐私声明同意；缺失/`false` → `must_accept` |
| `company` | string | 否 | ≤180，空串视为未填 | 公司 |
| `country` | string | 否 | ≤100，空串视为未填 | 国家/地区 |
| `product` | enum | 否 | 见下表 | 意向产品 |
| `request` | enum | 否 | 见下表 | 询盘类型 |
| `application` | enum | 否 | 见下表 | 应用场景 |
| `quantity` | string | 否 | ≤100，空串视为未填 | 预估数量，自由文本 |
| `website` | string | 否 | ≤200 | **蜜罐**，正常用户必须留空 |

`company` / `country` / `quantity` 传空字符串 `""` 等同于未传，便于表单直接序列化。

**单行字段**（`name`、`email`、`company`、`country`、`quantity`、`website`）禁止包含 `\r`、`\n`、`\0`；命中返回 `400 VALIDATION_ERROR`（字段错误码 `invalid`），用于阻断邮件头注入。`message` 是多行字段，允许换行。

### 枚举值

`product`（与参考站产品一致）：
`gms` · `pgms` · `gml` · `pgpr` · `pge` · `ssl` · `csl` · `datem` · `citrem` · `lecithin` · `sugar-esters`

`request`：
`quotation`（Quotation）· `documents`（Technical documents）· `sample`（Sample）· `guidance`（Application guidance）

`application`：
`bakery` · `dairy` · `chocolate` · `beverages` · `fats` · `noodles`

> 参考站的 `request` 下拉框没有 `value`，前端接入时必须显式指定以上枚举值。

### 请求示例

```json
{
  "name": "Maria Rossi",
  "email": "maria.rossi@example.com",
  "message": "Please quote 1 tonne of GMS per month, CIF Genoa.",
  "consent": true,
  "company": "Rossi Foods S.p.A.",
  "country": "Italy",
  "product": "gms",
  "request": "quotation",
  "application": "bakery",
  "quantity": "1 tonne / month",
  "website": ""
}
```

## 2. 成功响应

`200 OK`

```json
{
  "ok": true,
  "data": {
    "id": "enq_m5x2k1_a1b2c3d4",
    "status": "sent",
    "receivedAt": "2026-12-16T08:00:00.000Z"
  }
}
```

| 字段 | 说明 |
|---|---|
| `id` | 询盘编号，同时出现在通知邮件正文与失败兜底日志中；蜜罐命中时也会返回，用于关联审计日志 |
| `status` | `sent` = 已交给邮件服务；`accepted` = 蜜罐命中，已静默丢弃（不发送、不存储线索，仅记审计） |
| `receivedAt` | 服务端接收时间（ISO 8601，UTC） |

## 3. 错误响应

```json
{
  "ok": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Some fields need attention. Please review the highlighted fields.",
    "requestId": "req_9f8e7d6c5b4a",
    "fields": [
      { "field": "email", "code": "invalid", "message": "Please enter a valid email address." }
    ]
  }
}
```

| `code` | HTTP | 触发条件 | 前端处理建议 |
|---|---|---|---|
| `VALIDATION_ERROR` | 400 | zod 校验失败、请求体不是 JSON 对象 | 按 `fields[].field` 高亮字段并显示 `message` |
| `INVALID_JSON` | 400 | 请求体无法解析 | 提示重试；属前端缺陷，需上报 |
| `UNSUPPORTED_MEDIA_TYPE` | 415 | `Content-Type` 不是 JSON | 修正请求头 |
| `PAYLOAD_TOO_LARGE` | 413 | 请求体 > `ENQUIRY_MAX_BODY_BYTES`（默认 32 KiB） | 提示精简内容 |
| `METHOD_NOT_ALLOWED` | 405 | 非 POST/OPTIONS；响应带 `Allow` | 修正调用方式 |
| `ORIGIN_NOT_ALLOWED` | 403 | 请求带 `Origin` 且不在 `ENQUIRY_ALLOWED_ORIGINS` 允许列表 | 检查部署域名配置；同域提交正常不会触发 |
| `RATE_LIMITED` | 429 | 超出单 IP 频率限制；响应带 `Retry-After` 秒数 | 禁用提交按钮并倒计时，保留表单内容 |
| `MAIL_DELIVERY_FAILED` | 502 | Resend 重试后仍失败（或生产环境未配置密钥） | 展示兜底联系方式，带上 `error.reference`；线索已写入兜底日志 |
| `INTERNAL_ERROR` | 500 | 未预期异常 | 通用错误提示 + 兜底邮箱 |

错误对象字段：

- `requestId`：每次请求唯一，用于在 Vercel 日志中检索（日志事件如 `enquiry.validation_failed`、`enquiry.origin_blocked`、`enquiry.honeypot_triggered`、`enquiry.mail_failed`）
- `retryAfterSeconds`：仅 429
- `reference`：`MAIL_DELIVERY_FAILED` 时为询盘编号；蜜罐命中时 `data.id` 即审计 reference
- `fields[]`：仅 `VALIDATION_ERROR`

字段错误码：`required` · `invalid` · `too_short` · `too_long` · `unsupported_value` · `must_accept`

## 4. 防滥用行为

1. **来源校验（Origin）**：请求携带 `Origin` 时，必须命中 `ENQUIRY_ALLOWED_ORIGINS`（逗号分隔，默认 `https://www.flaiafood.com`, `https://flaiafood.com`），否则返回 `403 ORIGIN_NOT_ALLOWED`，不发信、不计数。无 `Origin` 的请求（curl、服务端调用、测试）保持可用。
2. **蜜罐**（`website`）：非空即判定为机器人，返回 `200`（`status: "accepted"`）且不发送邮件、不写兜底线索；同时写一条**脱敏审计日志** `enquiry.honeypot_triggered`（`time`、`reference`、`ipHash`、`userAgentHash`、`fieldLengths`），不含姓名、邮箱、正文或原始 IP/UA。响应中的 `data.id` 即审计 `reference`。
3. **限流**：按客户端 IP 固定窗口计数，默认 `10 次 / 10 分钟`（`ENQUIRY_RATE_LIMIT_MAX`、`ENQUIRY_RATE_LIMIT_WINDOW_SECONDS`）。取值顺序：`cf-connecting-ip` → `x-real-ip` → `x-forwarded-for` **最后一跳**；值必须通过 `net.isIP` 校验，非法值统一进入固定 `unknown` 桶，不能用任意字符串创建新桶。
4. **请求体上限**：先看 `Content-Length`，再按实际字节数二次校验。
5. 限流发生在业务校验之前，被限流的请求不会读取正文，也不会发信。

> 限流默认存储为**进程内内存**：单实例有效，Vercel 多实例并发时只能做到尽力而为。需要严格全局限流时必须替换为共享存储（如 Redis），属新增付费依赖，未在本期引入（见 README「已知缺口」）。

## 5. 投递失败与兜底

- Resend adapter 对网络错误、`408/425/429/5xx` 做指数退避重试，默认 3 次尝试（`ENQUIRY_MAIL_MAX_ATTEMPTS`），单次超时 8s。
- 最终失败时：调用 `LeadSink.persist()` 落一条 `[enquiry.fallback] {json}` 结构化日志（含完整字段与失败原因），再返回 502 + `reference`。**线索不丢**，可按日志人工补录或补发。
- 生产环境缺少 `RESEND_API_KEY` 时使用 `UnconfiguredMailer`：不会伪造成功，直接走上述失败兜底。

## 6. 隐私与合规

- 接口不设置任何 Cookie，不写入浏览器存储，不接分析工具（对应 D15）。
- 正常日志只记录 `requestId`、`enquiryId`、产品/应用枚举、失败原因；**不记录**姓名、邮箱、正文。
- 蜜罐审计日志只记录哈希（SHA-256）与字段长度，不记录原始 IP、UA 或提交内容。
- 兜底日志为防丢单包含完整询盘内容，属个人数据；留存期应与 Resend 侧及隐私政策声明一致，需法务确认（本包不实现日志轮转）。
- 前端提交前必须展示隐私声明与同意勾选框，文案由 `web/` 与法务负责（本包只强制 `consent === true`）。

## 7. 不在本契约内

- Cloudflare Turnstile 校验（D14 未要求，且需客户站点密钥；预留为后续增强）
- 自动回复邮件、CRM 同步、数据库持久化
- SMTP 通道（本期只实现 Resend，`Mailer` 接口可直接扩展）
