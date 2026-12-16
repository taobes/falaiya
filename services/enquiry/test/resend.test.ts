import { describe, expect, it, vi } from "vitest";
import { MailDeliveryError, type MailMessage } from "../src/mail/types";
import { ResendMailer } from "../src/mail/resend";

const message: MailMessage = {
  to: "sales@flaiafood.com",
  from: "Flaia Website <no-reply@flaiafood.com>",
  replyTo: "buyer@example.com",
  subject: "[Flaia enquiry enq_1] GMS — Rossi Foods",
  text: "Plain text",
  html: "<p>HTML</p>",
};

function jsonResponse(body: unknown, init: ResponseInit = {}): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { "Content-Type": "application/json" },
    ...init,
  });
}

describe("ResendMailer", () => {
  it("posts the message with bearer auth and maps the Resend id", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ id: "resend_abc" }, { status: 200 }));
    const mailer = new ResendMailer({ apiKey: "re_test_key", fetchImpl, retryDelayMs: 0 });

    const result = await mailer.send(message);

    expect(result).toEqual({ messageId: "resend_abc" });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.resend.com/emails");
    expect(init.method).toBe("POST");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer re_test_key");
    expect(JSON.parse(init.body as string)).toMatchObject({
      from: message.from,
      to: [message.to],
      subject: message.subject,
      reply_to: "buyer@example.com",
      text: message.text,
      html: message.html,
    });
  });

  it("retries 5xx responses and succeeds", async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse({ message: "upstream" }, { status: 503 }))
      .mockResolvedValueOnce(jsonResponse({ id: "resend_retry" }, { status: 200 }));
    const delays: number[] = [];
    const mailer = new ResendMailer({
      apiKey: "re_test_key",
      fetchImpl: fetchImpl as unknown as typeof fetch,
      retryDelayMs: 25,
      sleep: async (ms) => void delays.push(ms),
    });

    await expect(mailer.send(message)).resolves.toEqual({ messageId: "resend_retry" });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(delays).toEqual([25]);
  });

  it("does not retry non-retryable client errors", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ message: "invalid from" }, { status: 422 }));
    const mailer = new ResendMailer({ apiKey: "re_test_key", fetchImpl, retryDelayMs: 0 });

    await expect(mailer.send(message)).rejects.toMatchObject({
      name: "MailDeliveryError",
      provider: "resend",
      status: 422,
      retryable: false,
    });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("gives up after maxAttempts and surfaces the last error", async () => {
    const fetchImpl = vi.fn(async () => jsonResponse({ message: "boom" }, { status: 500 }));
    const mailer = new ResendMailer({ apiKey: "re_test_key", fetchImpl, maxAttempts: 3, retryDelayMs: 0, sleep: async () => {} });

    await expect(mailer.send(message)).rejects.toBeInstanceOf(MailDeliveryError);
    expect(fetchImpl).toHaveBeenCalledTimes(3);
  });

  it("treats network failures as retryable", async () => {
    const fetchImpl = vi.fn(async () => {
      throw new TypeError("fetch failed");
    });
    const mailer = new ResendMailer({ apiKey: "re_test_key", fetchImpl, maxAttempts: 2, retryDelayMs: 0, sleep: async () => {} });

    await expect(mailer.send(message)).rejects.toMatchObject({ provider: "resend", retryable: true });
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it("aborts a hung request after the timeout", async () => {
    const fetchImpl = vi.fn(
      (_url: string | URL | Request, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => reject(new Error("aborted")));
        }),
    );
    const mailer = new ResendMailer({
      apiKey: "re_test_key",
      fetchImpl: fetchImpl as unknown as typeof fetch,
      maxAttempts: 1,
      timeoutMs: 10,
    });

    await expect(mailer.send(message)).rejects.toBeInstanceOf(MailDeliveryError);
  });
});
