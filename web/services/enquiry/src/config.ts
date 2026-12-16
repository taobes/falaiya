import { BRAND } from "./mail/templates";

export interface EnquiryConfig {
  /** Runtime environment, from NODE_ENV / VERCEL_ENV. */
  environment: string;
  brand: { name: string; legalName: string; supportEmail: string };
  mail: {
    provider: "auto" | "resend" | "mock";
    apiKey?: string;
    from: string;
    to: string;
    maxAttempts: number;
    retryDelayMs: number;
    timeoutMs: number;
  };
  rateLimit: { limit: number; windowMs: number };
  maxBodyBytes: number;
  /** Origins allowed to submit; requests without an Origin header stay allowed. */
  allowedOrigins: string[];
}

export type EnvSource = Record<string, string | undefined>;

export const DEFAULT_ALLOWED_ORIGINS = ["https://www.flaiafood.com", "https://flaiafood.com"] as const;

/** Origins are compared without trailing slashes and case-insensitively for scheme/host. */
export function normalizeOrigin(value: string): string {
  return value.trim().replace(/\/+$/, "").toLowerCase();
}

function parseOrigins(value: string | undefined): string[] {
  const raw = nonEmpty(value);
  if (!raw) return [...DEFAULT_ALLOWED_ORIGINS];
  const origins = raw
    .split(",")
    .map((origin) => normalizeOrigin(origin))
    .filter((origin) => origin.length > 0);
  return origins.length > 0 ? origins : [...DEFAULT_ALLOWED_ORIGINS];
}

function positiveInt(value: string | undefined, fallback: number, min = 1): number {
  if (!value) return fallback;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed >= min ? parsed : fallback;
}

function nonEmpty(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

function mailProvider(value: string | undefined): EnquiryConfig["mail"]["provider"] {
  if (value === "resend" || value === "mock") return value;
  return "auto";
}

/**
 * D04: public identity is Flaia / Hainan Flaia Industry Co., Ltd. /
 * sales@flaiafood.com. From/to addresses stay environment-overridable so the
 * Resend verified domain can be swapped without a code change.
 */
export function loadConfigFromEnv(env: EnvSource = process.env): EnquiryConfig {
  const supportEmail = nonEmpty(env.ENQUIRY_SUPPORT_EMAIL) ?? BRAND.supportEmail;
  return {
    environment: nonEmpty(env.VERCEL_ENV) ?? nonEmpty(env.NODE_ENV) ?? "development",
    brand: {
      name: BRAND.name,
      legalName: BRAND.legalName,
      supportEmail,
    },
    mail: {
      provider: mailProvider(nonEmpty(env.ENQUIRY_MAIL_PROVIDER)),
      apiKey: nonEmpty(env.RESEND_API_KEY),
      from: nonEmpty(env.ENQUIRY_FROM_EMAIL) ?? `${BRAND.name} Website <no-reply@flaiafood.com>`,
      to: nonEmpty(env.ENQUIRY_TO_EMAIL) ?? supportEmail,
      maxAttempts: positiveInt(env.ENQUIRY_MAIL_MAX_ATTEMPTS, 3),
      retryDelayMs: positiveInt(env.ENQUIRY_MAIL_RETRY_DELAY_MS, 400, 0),
      timeoutMs: positiveInt(env.ENQUIRY_MAIL_TIMEOUT_MS, 8_000),
    },
    rateLimit: {
      limit: positiveInt(env.ENQUIRY_RATE_LIMIT_MAX, 10),
      windowMs: positiveInt(env.ENQUIRY_RATE_LIMIT_WINDOW_SECONDS, 600) * 1000,
    },
    maxBodyBytes: positiveInt(env.ENQUIRY_MAX_BODY_BYTES, 32_768),
    allowedOrigins: parseOrigins(env.ENQUIRY_ALLOWED_ORIGINS),
  };
}
