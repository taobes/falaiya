import type { EnquiryConfig } from "../config";
import { MockMailer, UnconfiguredMailer } from "./mock";
import { ResendMailer } from "./resend";
import type { Mailer } from "./types";

export interface MailerLogger {
  info(event: string, fields?: Record<string, unknown>): void;
  warn(event: string, fields?: Record<string, unknown>): void;
}

/**
 * Resolution order:
 *  1. ENQUIRY_MAIL_PROVIDER=mock  -> MockMailer (default before the Resend account exists)
 *  2. ENQUIRY_MAIL_PROVIDER=resend -> ResendMailer, or UnconfiguredMailer without a key
 *  3. auto: Resend when RESEND_API_KEY is set, otherwise MockMailer in
 *     development and UnconfiguredMailer in production (never fake success).
 */
export function createMailer(config: EnquiryConfig, logger?: MailerLogger): Mailer {
  const { provider, apiKey } = config.mail;

  if (provider === "mock") {
    logger?.warn("enquiry.mail.mock_enabled", { reason: "ENQUIRY_MAIL_PROVIDER=mock" });
    return new MockMailer();
  }

  if (apiKey) {
    return new ResendMailer({
      apiKey,
      maxAttempts: config.mail.maxAttempts,
      retryDelayMs: config.mail.retryDelayMs,
      timeoutMs: config.mail.timeoutMs,
      onRetry: ({ attempt, delayMs, reason }) =>
        logger?.warn("enquiry.mail.retry", { attempt, delayMs, reason }),
    });
  }

  if (config.environment === "production" || provider === "resend") {
    logger?.warn("enquiry.mail.unconfigured", { reason: "RESEND_API_KEY is missing" });
    return new UnconfiguredMailer();
  }

  logger?.warn("enquiry.mail.mock_default", { reason: "RESEND_API_KEY is missing outside production" });
  return new MockMailer();
}

export { MockMailer, UnconfiguredMailer } from "./mock";
export { ResendMailer } from "./resend";
export { ConsoleLeadSink, MailDeliveryError } from "./types";
export type { EnquiryMailPayload, EnquiryMeta, LeadRecord, LeadSink, Mailer, MailMessage } from "./types";
export { buildNotification, buildSubject, buildText, buildHtml } from "./templates";
