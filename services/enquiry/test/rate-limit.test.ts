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
  it("uses the last x-forwarded-for hop, not the client-supplied first one", () => {
    const request = new Request("https://example.com/api/enquiry", {
      headers: { "X-Forwarded-For": "203.0.113.7, 70.41.3.18" },
    });
    expect(clientKeyFromRequest(request)).toBe("70.41.3.18");
  });

  it("prefers cf-connecting-ip over x-real-ip and x-forwarded-for", () => {
    const request = new Request("https://example.com", {
      headers: {
        "CF-Connecting-IP": "198.51.100.4",
        "X-Real-IP": "198.51.100.5",
        "X-Forwarded-For": "203.0.113.7, 198.51.100.6",
      },
    });
    expect(clientKeyFromRequest(request)).toBe("198.51.100.4");
  });

  it("prefers x-real-ip over x-forwarded-for", () => {
    const request = new Request("https://example.com", {
      headers: { "X-Real-IP": "198.51.100.5", "X-Forwarded-For": "203.0.113.7, 198.51.100.6" },
    });
    expect(clientKeyFromRequest(request)).toBe("198.51.100.5");
  });

  it("maps invalid values to the shared unknown bucket", () => {
    expect(
      clientKeyFromRequest(new Request("https://example.com", { headers: { "X-Real-IP": "not-an-ip" } })),
    ).toBe("unknown");
    expect(
      clientKeyFromRequest(
        new Request("https://example.com", { headers: { "X-Forwarded-For": "203.0.113.7, 999.999.999.999" } }),
      ),
    ).toBe("unknown");
  });

  it("returns unknown when no IP header is present", () => {
    expect(clientKeyFromRequest(new Request("https://example.com"))).toBe("unknown");
  });
});
