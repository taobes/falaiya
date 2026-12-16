import { describe, expect, it } from "vitest";
import { loadConfigFromEnv } from "../src/config";
import { createMailer } from "../src/mail/index";
import { MockMailer, UnconfiguredMailer } from "../src/mail/mock";
import { ResendMailer } from "../src/mail/resend";

describe("loadConfigFromEnv", () => {
  it("defaults to the D04 brand identity and a mock mailer", () => {
    const config = loadConfigFromEnv({ NODE_ENV: "development" });
    expect(config.brand).toEqual({
      name: "Flaia",
      legalName: "Hainan Flaia Industry Co., Ltd.",
      supportEmail: "sales@flaiafood.com",
    });
    expect(config.mail.from).toBe("Flaia Website <no-reply@flaiafood.com>");
    expect(config.mail.to).toBe("sales@flaiafood.com");
    expect(config.mail.provider).toBe("auto");
    expect(config.mail.apiKey).toBeUndefined();
    expect(config.rateLimit).toEqual({ limit: 10, windowMs: 600_000 });
    expect(config.maxBodyBytes).toBe(32_768);
    expect(config.allowedOrigins).toEqual(["https://www.flaiafood.com", "https://flaiafood.com"]);
  });

  it("reads overrides and ignores invalid numbers", () => {
    const config = loadConfigFromEnv({
      VERCEL_ENV: "production",
      RESEND_API_KEY: "re_live",
      ENQUIRY_FROM_EMAIL: "Flaia <forms@flaiafood.com>",
      ENQUIRY_TO_EMAIL: "leads@flaiafood.com",
      ENQUIRY_SUPPORT_EMAIL: "hello@flaiafood.com",
      ENQUIRY_RATE_LIMIT_MAX: "3",
      ENQUIRY_RATE_LIMIT_WINDOW_SECONDS: "60",
      ENQUIRY_MAX_BODY_BYTES: "not-a-number",
      ENQUIRY_ALLOWED_ORIGINS: "https://staging.example.com, https://FlaiaFood.com/ ",
    });
    expect(config.environment).toBe("production");
    expect(config.mail.from).toBe("Flaia <forms@flaiafood.com>");
    expect(config.mail.to).toBe("leads@flaiafood.com");
    expect(config.brand.supportEmail).toBe("hello@flaiafood.com");
    expect(config.rateLimit).toEqual({ limit: 3, windowMs: 60_000 });
    expect(config.maxBodyBytes).toBe(32_768);
    expect(config.allowedOrigins).toEqual(["https://staging.example.com", "https://flaiafood.com"]);
  });
});

describe("createMailer", () => {
  const base = loadConfigFromEnv({ NODE_ENV: "development" });

  it("uses mock by default outside production when no key is present", () => {
    expect(createMailer(base)).toBeInstanceOf(MockMailer);
  });

  it("uses mock when explicitly requested, even with a key", () => {
    const config = loadConfigFromEnv({ NODE_ENV: "production", RESEND_API_KEY: "re_live", ENQUIRY_MAIL_PROVIDER: "mock" });
    expect(createMailer(config)).toBeInstanceOf(MockMailer);
  });

  it("uses Resend once the API key exists", () => {
    const config = loadConfigFromEnv({ NODE_ENV: "production", RESEND_API_KEY: "re_live" });
    expect(createMailer(config)).toBeInstanceOf(ResendMailer);
  });

  it("never fakes success in production without a key", () => {
    const config = loadConfigFromEnv({ NODE_ENV: "production" });
    expect(createMailer(config)).toBeInstanceOf(UnconfiguredMailer);
  });
});
