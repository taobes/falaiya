import { describe, expect, it } from "vitest";
import { MemoryRateLimitStore, RateLimiter, clientKeyFromRequest } from "../src/rate-limit";

describe("MemoryRateLimitStore", () => {
  it("allows up to the limit inside one window, then blocks", async () => {
    let now = 1_700_000_000_000;
    const limiter = new RateLimiter(new MemoryRateLimitStore(), { limit: 2, windowMs: 60_000 }, () => now);

    expect((await limiter.check("ip-1")).allowed).toBe(true);
    expect((await limiter.check("ip-1")).remaining).toBe(0);

    const blocked = await limiter.check("ip-1");
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
    expect(blocked.retryAfterSeconds).toBeLessThanOrEqual(60);

    expect((await limiter.check("ip-2")).allowed).toBe(true);
  });

  it("resets after the window elapses", async () => {
    let now = 1_700_000_000_000;
    const limiter = new RateLimiter(new MemoryRateLimitStore(), { limit: 1, windowMs: 60_000 }, () => now);

    expect((await limiter.check("ip-1")).allowed).toBe(true);
    expect((await limiter.check("ip-1")).allowed).toBe(false);

    now += 60_001;
    expect((await limiter.check("ip-1")).allowed).toBe(true);
  });
});

describe("clientKeyFromRequest", () => {
  it("uses the first x-forwarded-for entry", () => {
    const request = new Request("https://example.com/api/enquiry", {
      headers: { "X-Forwarded-For": "203.0.113.7, 70.41.3.18" },
    });
    expect(clientKeyFromRequest(request)).toBe("203.0.113.7");
  });

  it("falls back to cf-connecting-ip, x-real-ip and finally unknown", () => {
    expect(
      clientKeyFromRequest(new Request("https://example.com", { headers: { "CF-Connecting-IP": "198.51.100.4" } })),
    ).toBe("198.51.100.4");
    expect(
      clientKeyFromRequest(new Request("https://example.com", { headers: { "X-Real-IP": "198.51.100.5" } })),
    ).toBe("198.51.100.5");
    expect(clientKeyFromRequest(new Request("https://example.com"))).toBe("unknown");
  });
});
