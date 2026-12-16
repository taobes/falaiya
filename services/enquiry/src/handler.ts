import { loadConfigFromEnv, type EnquiryConfig } from "./config";
import {
  CONTRACT_VERSION,
  ENQUIRY_ERROR_CODES,
  type EnquiryErrorCode,
  type EnquiryErrorResponse,
  type EnquiryFieldError,
  type EnquirySuccessResponse,
} from "./contract";
import { consoleLogger, type Logger } from "./logger";
import { createMailer } from "./mail/index";
import { buildNotification } from "./mail/templates";
import { ConsoleLeadSink, type LeadSink, type Mailer } from "./mail/types";
import { clientKeyFromRequest, MemoryRateLimitStore, RateLimiter } from "./rate-limit";
import { isSpamSubmission, parseEnquiry } from "./schema";

export interface EnquiryHandlerOptions {
  config?: EnquiryConfig;
  mailer?: Mailer;
  limiter?: RateLimiter;
  leadSink?: LeadSink;
  logger?: Logger;
  clock?: () => number;
  generateId?: () => string;
  clientKey?: (request: Request) => string;
}

export type EnquiryHandler = (request: Request) => Promise<Response>;

const STATUS_BY_CODE: Record<EnquiryErrorCode, number> = {
  VALIDATION_ERROR: 400,
  INVALID_JSON: 400,
  UNSUPPORTED_MEDIA_TYPE: 415,
  PAYLOAD_TOO_LARGE: 413,
  METHOD_NOT_ALLOWED: 405,
  RATE_LIMITED: 429,
  MAIL_DELIVERY_FAILED: 502,
  INTERNAL_ERROR: 500,
};

function encodeId(randomBytes: Uint8Array): string {
  return Array.from(randomBytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function createEnquiryId(now = Date.now()): string {
  const bytes = new Uint8Array(4);
  globalThis.crypto.getRandomValues(bytes);
  return `enq_${now.toString(36)}_${encodeId(bytes)}`;
}

function jsonResponse(body: unknown, status: number, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Enquiry-Contract": CONTRACT_VERSION,
      ...headers,
    },
  });
}

function errorResponse(
  code: EnquiryErrorCode,
  message: string,
  requestId: string,
  extra: { fields?: EnquiryFieldError[]; retryAfterSeconds?: number; reference?: string } = {},
): Response {
  const body: EnquiryErrorResponse = {
    ok: false,
    error: { code, message, requestId, ...extra },
  };
  const headers: Record<string, string> = {};
  if (extra.retryAfterSeconds !== undefined) headers["Retry-After"] = String(extra.retryAfterSeconds);
  if (code === ENQUIRY_ERROR_CODES.METHOD_NOT_ALLOWED) headers.Allow = "POST, OPTIONS";
  return jsonResponse(body, STATUS_BY_CODE[code], headers);
}

function isJsonContentType(value: string | null): boolean {
  if (!value) return false;
  const mime = value.split(";")[0]?.trim().toLowerCase() ?? "";
  return mime === "application/json" || mime.endsWith("+json");
}

function headerWithin(value: string | null, max: number): string | undefined {
  if (!value) return undefined;
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  return trimmed.length > max ? `${trimmed.slice(0, max)}…` : trimmed;
}

/**
 * Portable POST /api/enquiry handler: standard Fetch API in, Fetch Response out.
 * Mount it in Next.js App Router, Vercel Functions, Hono, Cloudflare Workers, etc.
 */
export function createEnquiryHandler(options: EnquiryHandlerOptions = {}): EnquiryHandler {
  const config = options.config ?? loadConfigFromEnv();
  const logger = options.logger ?? consoleLogger;
  const mailer = options.mailer ?? createMailer(config, logger);
  const clock = options.clock ?? Date.now;
  const limiter =
    options.limiter ?? new RateLimiter(new MemoryRateLimitStore(), config.rateLimit, clock);
  const leadSink = options.leadSink ?? new ConsoleLeadSink();
  const generateId = options.generateId ?? (() => createEnquiryId(clock()));
  const clientKey = options.clientKey ?? clientKeyFromRequest;

  return async function handleEnquiry(request: Request): Promise<Response> {
    const requestId = `req_${encodeId(randomIdBytes())}`;

    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: { Allow: "POST, OPTIONS", "Cache-Control": "no-store" },
      });
    }

    if (request.method !== "POST") {
      return errorResponse(
        ENQUIRY_ERROR_CODES.METHOD_NOT_ALLOWED,
        `Method ${request.method} is not allowed. Use POST.`,
        requestId,
      );
    }

    try {
      const limitKey = clientKey(request);
      const limit = await limiter.check(limitKey);
      if (!limit.allowed) {
        logger.warn("enquiry.rate_limited", { requestId, retryAfterSeconds: limit.retryAfterSeconds });
        return errorResponse(
          ENQUIRY_ERROR_CODES.RATE_LIMITED,
          "Too many enquiries from this address. Please try again later.",
          requestId,
          { retryAfterSeconds: limit.retryAfterSeconds },
        );
      }

      if (!isJsonContentType(request.headers.get("content-type"))) {
        return errorResponse(
          ENQUIRY_ERROR_CODES.UNSUPPORTED_MEDIA_TYPE,
          "Content-Type must be application/json.",
          requestId,
        );
      }

      const declaredLength = Number.parseInt(request.headers.get("content-length") ?? "", 10);
      if (Number.isFinite(declaredLength) && declaredLength > config.maxBodyBytes) {
        return errorResponse(
          ENQUIRY_ERROR_CODES.PAYLOAD_TOO_LARGE,
          `Request body must be ${config.maxBodyBytes} bytes or fewer.`,
          requestId,
        );
      }

      const rawBody = await request.arrayBuffer();
      if (rawBody.byteLength > config.maxBodyBytes) {
        return errorResponse(
          ENQUIRY_ERROR_CODES.PAYLOAD_TOO_LARGE,
          `Request body must be ${config.maxBodyBytes} bytes or fewer.`,
          requestId,
        );
      }

      let body: unknown;
      try {
        body = JSON.parse(new TextDecoder().decode(rawBody));
      } catch {
        return errorResponse(ENQUIRY_ERROR_CODES.INVALID_JSON, "Request body must be valid JSON.", requestId);
      }

      if (typeof body !== "object" || body === null || Array.isArray(body)) {
        return errorResponse(ENQUIRY_ERROR_CODES.VALIDATION_ERROR, "Request body must be a JSON object.", requestId, {
          fields: [{ field: "_root", code: "invalid", message: "Expected a JSON object." }],
        });
      }

      const parsed = parseEnquiry(body);
      if (!parsed.success) {
        logger.info("enquiry.validation_failed", {
          requestId,
          fields: parsed.fields.map((field) => field.field),
        });
        return errorResponse(
          ENQUIRY_ERROR_CODES.VALIDATION_ERROR,
          "Some fields need attention. Please review the highlighted fields.",
          requestId,
          { fields: parsed.fields },
        );
      }

      const receivedAt = new Date(clock()).toISOString();

      if (isSpamSubmission(parsed.data)) {
        // Honeypot: answer like a normal success so bots do not learn, but
        // never send or store the submission.
        logger.warn("enquiry.honeypot_triggered", { requestId });
        const success: EnquirySuccessResponse = {
          ok: true,
          data: { id: generateId(), status: "accepted", receivedAt },
        };
        return jsonResponse(success, 200);
      }

      const enquiryId = generateId();
      const payload = {
        id: enquiryId,
        data: parsed.data,
        meta: {
          receivedAt,
          userAgent: headerWithin(request.headers.get("user-agent"), 300),
          referer: headerWithin(request.headers.get("referer"), 500),
          clientIp: limitKey === "unknown" ? undefined : limitKey,
        },
      };

      try {
        const result = await mailer.send(buildNotification(payload, { from: config.mail.from, to: config.mail.to }));
        logger.info("enquiry.sent", {
          requestId,
          enquiryId,
          messageId: result.messageId,
          product: parsed.data.product ?? null,
        });
        const success: EnquirySuccessResponse = {
          ok: true,
          data: { id: enquiryId, status: "sent", receivedAt },
        };
        return jsonResponse(success, 200);
      } catch (error) {
        const message = error instanceof Error ? error.message : "Unknown mail error";
        logger.error("enquiry.mail_failed", { requestId, enquiryId, provider: mailer.provider, message });
        try {
          await leadSink.persist({
            id: enquiryId,
            receivedAt,
            payload: parsed.data,
            meta: payload.meta,
            failure: { provider: mailer.provider, message },
          });
        } catch (sinkError) {
          logger.error("enquiry.fallback_failed", {
            requestId,
            enquiryId,
            message: sinkError instanceof Error ? sinkError.message : "Unknown sink error",
          });
        }
        return errorResponse(
          ENQUIRY_ERROR_CODES.MAIL_DELIVERY_FAILED,
          `We could not deliver your enquiry. Please email ${config.brand.supportEmail} directly and quote reference ${enquiryId}.`,
          requestId,
          { reference: enquiryId },
        );
      }
    } catch (error) {
      logger.error("enquiry.unhandled", {
        requestId,
        message: error instanceof Error ? error.message : "Unknown error",
      });
      return errorResponse(
        ENQUIRY_ERROR_CODES.INTERNAL_ERROR,
        "Something went wrong. Please try again or email us directly.",
        requestId,
      );
    }
  };
}

function randomIdBytes(): Uint8Array {
  const bytes = new Uint8Array(6);
  globalThis.crypto.getRandomValues(bytes);
  return bytes;
}
