import type { EnquiryRequest } from "../contract";

export interface EnquiryMeta {
  /** ISO timestamp. */
  receivedAt: string;
  userAgent?: string;
  referer?: string;
  /** Left-most `x-forwarded-for` value; useful for support, never shown to the enquirer. */
  clientIp?: string;
}

export interface EnquiryMailPayload {
  id: string;
  data: EnquiryRequest;
  meta: EnquiryMeta;
}

export interface MailMessage {
  to: string;
  from: string;
  subject: string;
  text: string;
  html: string;
  replyTo?: string;
}

export interface Mailer {
  readonly provider: string;
  send(message: MailMessage): Promise<{ messageId: string }>;
}

export class MailDeliveryError extends Error {
  readonly provider: string;
  readonly status?: number;
  readonly retryable: boolean;

  constructor(
    message: string,
    options: { provider: string; status?: number; retryable?: boolean; cause?: unknown } = { provider: "unknown" },
  ) {
    super(message, { cause: options.cause });
    this.name = "MailDeliveryError";
    this.provider = options.provider;
    this.status = options.status;
    this.retryable = options.retryable ?? false;
  }
}

/** Persists a lead when email delivery fails, so no enquiry is silently lost. */
export interface LeadRecord {
  id: string;
  receivedAt: string;
  payload: EnquiryRequest;
  meta: EnquiryMeta;
  failure: { provider: string; message: string };
}

export interface LeadSink {
  persist(record: LeadRecord): Promise<void>;
}

/** Vercel/Lambda log based fallback: one JSON line per lost lead. */
export class ConsoleLeadSink implements LeadSink {
  constructor(private readonly write: (line: string) => void = (line) => console.error(line)) {}

  async persist(record: LeadRecord): Promise<void> {
    this.write(`[enquiry.fallback] ${JSON.stringify(record)}`);
  }
}
