import { describe, expect, it } from "vitest";
import type { EnquiryErrorResponse, EnquirySuccessResponse } from "../src/contract";
import { createEnquiryHandler } from "../src/handler";
import { MockMailer } from "../src/mail/mock";
import type { LeadRecord, LeadSink } from "../src/mail/types";
import { MemoryRateLimitStore, RateLimiter } from "../src/rate-limit";
import type { Logger } from "../src/logger";
import { enquiryBody, jsonRequest, testConfig } from "./helpers";

const silentLogger: Logger = { info: () => {}, warn: () => {}, error: () => {} };

interface CapturedLog {
  level: "info" | "warn" | "error";
  event: string;
  fields: Record<string, unknown>;
}

function captureLogger(): { logger: Logger; entries: CapturedLog[] } {
  const entries: CapturedLog[] = [];
  const push = (level: CapturedLog["level"]) => (event: string, fields: Record<string, unknown> = {}) => {
    entries.push({ level, event, fields });
  };
  return { logger: { info: push("info"), warn: push("warn"), error: push("error") }, entries };
}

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

describe("client IP and Origin trust", () => {
  it("does not let a spoofed first X-Forwarded-For hop bypass the limit", async () => {
    const limiter = new RateLimiter(new MemoryRateLimitStore(), { limit: 2, windowMs: 600_000 });
    const { handler } = setup({ limiter });

    const statuses: number[] = [];
    for (let i = 1; i <= 3; i += 1) {
      statuses.push(
        (
          await handler(
            jsonRequest(enquiryBody(), { headers: { "X-Forwarded-For": `203.0.113.${i}, 198.51.100.77` } }),
          )
        ).status,
      );
    }

    expect(statuses).toEqual([200, 200, 429]);
  });

  it("uses cf-connecting-ip even when x-forwarded-for changes", async () => {
    const limiter = new RateLimiter(new MemoryRateLimitStore(), { limit: 2, windowMs: 600_000 });
    const { handler } = setup({ limiter });

    const statuses: number[] = [];
    for (let i = 1; i <= 3; i += 1) {
      statuses.push(
        (
          await handler(
            jsonRequest(enquiryBody(), {
              headers: { "CF-Connecting-IP": "198.51.100.42", "X-Forwarded-For": `203.0.113.${i}` },
            }),
          )
        ).status,
      );
    }

    expect(statuses).toEqual([200, 200, 429]);
  });

  it("puts invalid IP header values into one shared unknown bucket", async () => {
    const limiter = new RateLimiter(new MemoryRateLimitStore(), { limit: 1, windowMs: 600_000 });
    const { handler } = setup({ limiter });

    const first = await handler(jsonRequest(enquiryBody(), { headers: { "X-Real-IP": "not-an-ip" } }));
    const second = await handler(jsonRequest(enquiryBody(), { headers: { "X-Real-IP": "another-bogus-value" } }));

    expect(first.status).toBe(200);
    expect(second.status).toBe(429);
  });

  it("accepts the configured production origins", async () => {
    for (const origin of ["https://www.flaiafood.com", "https://flaiafood.com"]) {
      const { handler } = setup();
      const response = await handler(jsonRequest(enquiryBody(), { headers: { Origin: origin } }));
      expect(response.status).toBe(200);
    }
  });

  it("rejects an unknown Origin with 403 and sends nothing", async () => {
    const { handler, mailer } = setup();
    const response = await handler(jsonRequest(enquiryBody(), { headers: { Origin: "https://evil.example" } }));
    const body = (await response.json()) as EnquiryErrorResponse;

    expect(response.status).toBe(403);
    expect(body.error.code).toBe("ORIGIN_NOT_ALLOWED");
    expect(mailer.sent).toHaveLength(0);
  });

  it("keeps requests without an Origin header working for curl and tests", async () => {
    const { handler } = setup();
    expect((await handler(jsonRequest(enquiryBody()))).status).toBe(200);
  });

  it("honours ENQUIRY_ALLOWED_ORIGINS overrides and rejects the defaults", async () => {
    const { handler } = setup({ config: testConfig({ allowedOrigins: ["https://staging.example.com"] }) });

    expect((await handler(jsonRequest(enquiryBody(), { headers: { Origin: "https://staging.example.com" } }))).status).toBe(200);
    expect((await handler(jsonRequest(enquiryBody(), { headers: { Origin: "https://www.flaiafood.com" } }))).status).toBe(403);
  });

  it("blocks a disallowed Origin on OPTIONS as well", async () => {
    const { handler } = setup();
    const response = await handler(
      new Request("https://www.example.com/api/enquiry", { method: "OPTIONS", headers: { Origin: "https://evil.example" } }),
    );
    expect(response.status).toBe(403);
  });
});

describe("honeypot audit trail", () => {
  it("answers 200, sends nothing, and logs a de-identified audit record", async () => {
    const { logger, entries } = captureLogger();
    const { handler, mailer, records } = setup({
      logger,
      generateId: () => "enq_honeypot_1",
      config: testConfig({ allowedOrigins: ["https://www.flaiafood.com"] }),
    });

    const response = await handler(
      jsonRequest(enquiryBody({ website: "https://spam.example" }), {
        headers: {
          Origin: "https://www.flaiafood.com",
          "CF-Connecting-IP": "203.0.113.55",
          "User-Agent": "spam-bot/1.0",
        },
      }),
    );
    const body = (await response.json()) as EnquirySuccessResponse;

    expect(response.status).toBe(200);
    expect(body.data).toEqual({
      id: "enq_honeypot_1",
      status: "accepted",
      receivedAt: expect.any(String),
    });
    expect(mailer.sent).toHaveLength(0);
    expect(records).toHaveLength(0);

    const auditEntries = entries.filter((entry) => entry.event === "enquiry.honeypot_triggered");
    expect(auditEntries).toHaveLength(1);
    const audit = auditEntries[0]!.fields;
    expect(audit).toMatchObject({
      reference: "enq_honeypot_1",
      ipHash: expect.stringMatching(/^[0-9a-f]{64}$/),
      userAgentHash: expect.stringMatching(/^[0-9a-f]{64}$/),
      fieldLengths: expect.objectContaining({
        name: expect.any(Number),
        email: expect.any(Number),
        message: expect.any(Number),
      }),
    });
    expect(audit.time).toEqual(expect.any(String));

    const serialized = JSON.stringify(auditEntries[0]);
    expect(serialized).not.toContain("maria.rossi@example.com");
    expect(serialized).not.toContain("Maria Rossi");
    expect(serialized).not.toContain("CIF Genoa");
    expect(serialized).not.toContain("spam.example");
    expect(serialized).not.toContain("203.0.113.55");
    expect(serialized).not.toContain("spam-bot/1.0");
  });
});

describe("mail header injection guard", () => {
  it("rejects CRLF and NUL in single-line fields", async () => {
    const cases: Array<[string, Record<string, unknown>]> = [
      ["name", { name: "Maria\r\nBcc: attacker@example.com" }],
      ["name", { name: "Maria\u0000Rossi" }],
      ["company", { company: "Rossi\r\nX-Injected: 1" }],
      ["country", { country: "Italy\nBcc: attacker@example.com" }],
      ["quantity", { quantity: "1 tonne\r\nBcc: attacker@example.com" }],
      ["email", { email: "maria@example.com\r\nBcc: attacker@example.com" }],
    ];

    for (const [field, overrides] of cases) {
      const { handler, mailer } = setup();
      const response = await handler(jsonRequest(enquiryBody(overrides)));
      const body = (await response.json()) as EnquiryErrorResponse;

      expect(response.status).toBe(400);
      expect(body.error.code).toBe("VALIDATION_ERROR");
      expect(body.error.fields?.some((error) => error.field === field)).toBe(true);
      expect(mailer.sent).toHaveLength(0);
    }
  });
});
