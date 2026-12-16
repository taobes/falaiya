import { MailDeliveryError, type Mailer, type MailMessage } from "./types";

export interface ResendMailerOptions {
  apiKey: string;
  fetchImpl?: typeof fetch;
  /** Per-attempt timeout. */
  timeoutMs?: number;
  /** Total attempts, including the first one. */
  maxAttempts?: number;
  retryDelayMs?: number;
  endpoint?: string;
  sleep?: (ms: number) => Promise<void>;
  onRetry?: (info: { attempt: number; delayMs: number; reason: string }) => void;
}

const RESEND_ENDPOINT = "https://api.resend.com/emails";

function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRetryableStatus(status: number): boolean {
  return status === 408 || status === 425 || status === 429 || status >= 500;
}

/**
 * Minimal Resend adapter built on fetch: no SDK dependency, works on Node and
 * Edge runtimes. Retries transient failures with exponential backoff.
 */
export class ResendMailer implements Mailer {
  readonly provider = "resend";
  private readonly fetchImpl: typeof fetch;
  private readonly timeoutMs: number;
  private readonly maxAttempts: number;
  private readonly retryDelayMs: number;
  private readonly endpoint: string;
  private readonly sleep: (ms: number) => Promise<void>;

  constructor(private readonly options: ResendMailerOptions) {
    this.fetchImpl = options.fetchImpl ?? fetch;
    this.timeoutMs = options.timeoutMs ?? 8_000;
    this.maxAttempts = Math.max(1, options.maxAttempts ?? 3);
    this.retryDelayMs = Math.max(0, options.retryDelayMs ?? 400);
    this.endpoint = options.endpoint ?? RESEND_ENDPOINT;
    this.sleep = options.sleep ?? defaultSleep;
  }

  async send(message: MailMessage): Promise<{ messageId: string }> {
    let lastError: MailDeliveryError | undefined;

    for (let attempt = 1; attempt <= this.maxAttempts; attempt += 1) {
      try {
        return await this.sendOnce(message);
      } catch (error) {
        const deliveryError =
          error instanceof MailDeliveryError
            ? error
            : new MailDeliveryError("Resend request failed", {
                provider: this.provider,
                retryable: true,
                cause: error,
              });
        lastError = deliveryError;
        if (!deliveryError.retryable || attempt === this.maxAttempts) break;
        const delayMs = this.retryDelayMs * 2 ** (attempt - 1);
        this.options.onRetry?.({ attempt, delayMs, reason: deliveryError.message });
        await this.sleep(delayMs);
      }
    }

    const statusSuffix = lastError?.status ? ` (HTTP ${lastError.status})` : "";
    throw new MailDeliveryError(`${lastError?.message ?? "Resend delivery failed"}${statusSuffix}`, {
      provider: this.provider,
      status: lastError?.status,
      retryable: lastError?.retryable ?? false,
      cause: lastError,
    });
  }

  private async sendOnce(message: MailMessage): Promise<{ messageId: string }> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const response = await this.fetchImpl(this.endpoint, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.options.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: message.from,
          to: [message.to],
          subject: message.subject,
          text: message.text,
          html: message.html,
          ...(message.replyTo ? { reply_to: message.replyTo } : {}),
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const detail = await response.text().catch(() => "");
        throw new MailDeliveryError(`Resend rejected the message: ${detail.slice(0, 300) || response.statusText}`, {
          provider: this.provider,
          status: response.status,
          retryable: isRetryableStatus(response.status),
        });
      }

      const body = (await response.json().catch(() => ({}))) as { id?: string };
      return { messageId: body.id ?? "resend_unknown" };
    } finally {
      clearTimeout(timeout);
    }
  }
}
