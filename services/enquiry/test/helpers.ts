import type { EnquiryConfig } from "../src/config";

export function testConfig(overrides: Partial<EnquiryConfig> = {}): EnquiryConfig {
  return {
    environment: "test",
    brand: {
      name: "Flaia",
      legalName: "Hainan Flaia Industry Co., Ltd.",
      supportEmail: "sales@flaiafood.com",
    },
    mail: {
      provider: "mock",
      from: "Flaia Website <no-reply@flaiafood.com>",
      to: "sales@flaiafood.com",
      maxAttempts: 3,
      retryDelayMs: 0,
      timeoutMs: 1_000,
    },
    rateLimit: { limit: 10, windowMs: 600_000 },
    maxBodyBytes: 32_768,
    allowedOrigins: ["https://www.flaiafood.com", "https://flaiafood.com"],
    ...overrides,
  };
}

export function enquiryBody(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    name: "Maria Rossi",
    email: "Maria.Rossi@Example.com ",
    message: "Please quote 1 tonne of GMS per month, CIF Genoa.",
    consent: true,
    company: "Rossi Foods S.p.A.",
    country: "Italy",
    product: "gms",
    request: "quotation",
    application: "bakery",
    quantity: "1 tonne / month",
    website: "",
    ...overrides,
  };
}

export function jsonRequest(body: unknown, init: RequestInit = {}): Request {
  const headers = new Headers(init.headers);
  if (!headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  return new Request("https://www.example.com/api/enquiry", {
    ...init,
    method: init.method ?? "POST",
    headers,
    body: JSON.stringify(body),
  });
}
