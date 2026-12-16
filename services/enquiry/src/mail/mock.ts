import { MailDeliveryError, type Mailer, type MailMessage } from "./types";

export interface MockMailerOptions {
  /** When set, `send` rejects — used to exercise the delivery-failure path. */
  failure?: { message?: string; retryable?: boolean };
}

/** Default mailer: records messages in memory and never touches the network. */
export class MockMailer implements Mailer {
  readonly provider = "mock";
  readonly sent: MailMessage[] = [];
  private sequence = 0;

  constructor(private readonly options: MockMailerOptions = {}) {}

  async send(message: MailMessage): Promise<{ messageId: string }> {
    if (this.options.failure) {
      throw new MailDeliveryError(this.options.failure.message ?? "Mock delivery failure", {
        provider: this.provider,
        retryable: this.options.failure.retryable ?? false,
      });
    }
    this.sent.push(message);
    this.sequence += 1;
    return { messageId: `mock_${this.sequence}` };
  }
}

/**
 * Used when production runs without a Resend key. It fails loudly instead of
 * pretending an enquiry was delivered; the handler then stores the lead and
 * returns MAIL_DELIVERY_FAILED.
 */
export class UnconfiguredMailer implements Mailer {
  readonly provider = "unconfigured";

  async send(): Promise<{ messageId: string }> {
    throw new MailDeliveryError("Mail provider is not configured (missing RESEND_API_KEY)", {
      provider: this.provider,
      retryable: false,
    });
  }
}
