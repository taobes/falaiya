import { describe, expect, it } from "vitest";
import type { EnquiryErrorResponse, EnquirySuccessResponse } from "../src/contract";
import { createEnquiryHandler } from "../src/handler";
import { MockMailer } from "../src/mail/mock";
import type { LeadRecord, LeadSink } from "../src/mail/types";
import { MemoryRateLimitStore, RateLimiter } from "../src/rate-limit";
import type { Logger } from "../src/logger";
import { enquiryBody, jsonRequest, testConfig } from "./helpers";

const silentLogger: Logger = { info: () => {}, warn: () => {}, error: () => {} };

function setup(overrides: Parameters<typeof createEnquiryHandler>[0] = {}) {
  const mailer = new MockMailer();
  const records: LeadRecord[] = [];
  const leadSink: LeadSink = { persist: async (record) => void records.push(record) };
  const handler = createEnquiryHandler({
    config: testConfig(),
    mailer,
    leadSink,
    logger: silentLogger,
    generateId: () => "enq_test_0001",
    ...overrides,
  });
  return { handler, mailer, records };
}

describe("POST /api/enquiry", () => {
  it("delivers a valid enquiry and returns the success envelope", async () => {
    const { handler, mailer } = setup();
    const response = await handler(jsonRequest(enquiryBody(), { headers: { Referer: "https://www.example.com/contact" } }));
    const body = (await response.json()) as EnquirySuccessResponse;

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("application/json");
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("x-enquiry-contract")).toBe("1.0");
    expect(body).toEqual({
      ok: true,
      data: { id: "enq_test_0001", status: "sent", receivedAt: expect.any(String) },
    });

    expect(mailer.sent).toHaveLength(1);
    const mail = mailer.sent[0]!;
    expect(mail.to).toBe("sales@flaiafood.com");
    expect(mail.from).toBe("Flaia Website <no-reply@flaiafood.com>");
    expect(mail.replyTo).toBe("maria.rossi@example.com");
    expect(mail.subject).toContain("GMS");
    expect(mail.subject).toContain("Rossi Foods S.p.A.");
    expect(mail.text).toContain("Reference: enq_test_0001");
    expect(mail.text).toContain("https://www.example.com/contact");
  });

  it("rejects non-POST methods with 405 and an Allow header", async () => {
    const { handler } = setup();
    const response = await handler(new Request("https://www.example.com/api/enquiry", { method: "GET" }));
    const body = (await response.json()) as EnquiryErrorResponse;

    expect(response.status).toBe(405);
    expect(response.headers.get("allow")).toBe("POST, OPTIONS");
    expect(body.error.code).toBe("METHOD_NOT_ALLOWED");
  });

  it("answers OPTIONS with 204", async () => {
    const { handler } = setup();
    const response = await handler(new Request("https://www.example.com/api/enquiry", { method: "OPTIONS" }));
    expect(response.status).toBe(204);
    expect(response.headers.get("allow")).toBe("POST, OPTIONS");
  });

  it("rejects non-JSON content types with 415", async () => {
    const { handler } = setup();
    const response = await handler(
      new Request("https://www.example.com/api/enquiry", {
        method: "POST",
        headers: { "Content-Type": "multipart/form-data" },
        body: "name=x",
      }),
    );
    expect(response.status).toBe(415);
    expect(((await response.json()) as EnquiryErrorResponse).error.code).toBe("UNSUPPORTED_MEDIA_TYPE");
  });

  it("rejects malformed JSON with 400 INVALID_JSON", async () => {
    const { handler } = setup();
    const response = await handler(
      new Request("https://www.example.com/api/enquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{not json",
      }),
    );
    expect(response.status).toBe(400);
    expect(((await response.json()) as EnquiryErrorResponse).error.code).toBe("INVALID_JSON");
  });

  it("rejects a JSON array body", async () => {
    const { handler } = setup();
    const response = await handler(jsonRequest([{ name: "x" }]));
    const body = (await response.json()) as EnquiryErrorResponse;
    expect(response.status).toBe(400);
    expect(body.error.code).toBe("VALIDATION_ERROR");
    expect(body.error.fields?.[0]).toMatchObject({ field: "_root", code: "invalid" });
  });

  it("returns field errors for invalid submissions and sends nothing", async () => {
    const { handler, mailer } = setup();
    const response = await handler(jsonRequest(enquiryBody({ email: "nope", consent: false })));
    const body = (await response.json()) as EnquiryErrorResponse;

    expect(response.status).toBe(400);
    expect(body.ok).toBe(false);
    expect(body.error.code).toBe("VALIDATION_ERROR");
    expect(body.error.requestId).toMatch(/^req_/);
    expect(body.error.fields).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: "email", code: "invalid" }),
        expect.objectContaining({ field: "consent", code: "must_accept" }),
      ]),
    );
    expect(mailer.sent).toHaveLength(0);
  });

  it("rejects bodies above the size limit with 413", async () => {
    const { handler } = setup({ config: testConfig({ maxBodyBytes: 64 }) });
    const response = await handler(jsonRequest(enquiryBody()));
    expect(response.status).toBe(413);
    expect(((await response.json()) as EnquiryErrorResponse).error.code).toBe("PAYLOAD_TOO_LARGE");
  });

  it("rejects declared content-length above the limit", async () => {
    const { handler } = setup({ config: testConfig({ maxBodyBytes: 64 }) });
    const response = await handler(
      new Request("https://www.example.com/api/enquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Content-Length": "9999" },
        body: "{}",
      }),
    );
    expect(response.status).toBe(413);
  });

  it("rate limits per client and returns Retry-After", async () => {
    const limiter = new RateLimiter(new MemoryRateLimitStore(), { limit: 2, windowMs: 600_000 });
    const { handler, mailer } = setup({ limiter });

    expect((await handler(jsonRequest(enquiryBody(), { headers: { "X-Forwarded-For": "203.0.113.7" } }))).status).toBe(200);
    expect((await handler(jsonRequest(enquiryBody(), { headers: { "X-Forwarded-For": "203.0.113.7" } }))).status).toBe(200);

    const blocked = await handler(jsonRequest(enquiryBody(), { headers: { "X-Forwarded-For": "203.0.113.7" } }));
    const body = (await blocked.json()) as EnquiryErrorResponse;

    expect(blocked.status).toBe(429);
    expect(body.error.code).toBe("RATE_LIMITED");
    expect(Number(blocked.headers.get("retry-after"))).toBeGreaterThan(0);
    expect(body.error.retryAfterSeconds).toBeGreaterThan(0);
    expect(mailer.sent).toHaveLength(2);

    // A different IP keeps its own budget.
    const other = await handler(jsonRequest(enquiryBody(), { headers: { "X-Forwarded-For": "198.51.100.9" } }));
    expect(other.status).toBe(200);
  });

  it("silently discards honeypot hits without sending mail", async () => {
    const { handler, mailer, records } = setup();
    const response = await handler(jsonRequest(enquiryBody({ website: "https://spam.example" })));
    const body = (await response.json()) as EnquirySuccessResponse;

    expect(response.status).toBe(200);
    expect(body).toEqual({
      ok: true,
      data: { id: "enq_test_0001", status: "accepted", receivedAt: expect.any(String) },
    });
    expect(mailer.sent).toHaveLength(0);
    expect(records).toHaveLength(0);
  });

  it("returns 502 with a reference and stores the lead when delivery fails", async () => {
    const { handler, records } = setup({ mailer: new MockMailer({ failure: { message: "Resend down" } }) });
    const response = await handler(jsonRequest(enquiryBody()));
    const body = (await response.json()) as EnquiryErrorResponse;

    expect(response.status).toBe(502);
    expect(body.error.code).toBe("MAIL_DELIVERY_FAILED");
    expect(body.error.reference).toBe("enq_test_0001");
    expect(body.error.message).toContain("sales@flaiafood.com");
    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({
      id: "enq_test_0001",
      failure: { provider: "mock", message: "Resend down" },
    });
    expect(records[0]!.payload.email).toBe("maria.rossi@example.com");
  });

  it("still answers 502 when the fallback sink also fails", async () => {
    const { handler } = setup({
      mailer: new MockMailer({ failure: {} }),
      leadSink: {
        persist: async () => {
          throw new Error("log sink unavailable");
        },
      },
    });
    const response = await handler(jsonRequest(enquiryBody()));
    expect(response.status).toBe(502);
    expect(((await response.json()) as EnquiryErrorResponse).error.code).toBe("MAIL_DELIVERY_FAILED");
  });

  it("returns 500 INTERNAL_ERROR for unexpected failures", async () => {
    const { handler } = setup({
      limiter: {
        check: async () => {
          throw new Error("store offline");
        },
      } as unknown as RateLimiter,
    });
    const response = await handler(jsonRequest(enquiryBody()));
    expect(response.status).toBe(500);
    expect(((await response.json()) as EnquiryErrorResponse).error.code).toBe("INTERNAL_ERROR");
  });
});
