import { describe, it, expect, vi } from "vitest";
import { InMemoryRateLimiter, CloudflareRateLimiter } from "../../src/worker/rate-limit.js";

describe("InMemoryRateLimiter", () => {
  it("allows requests within limit", async () => {
    const limiter = new InMemoryRateLimiter(5, 60000);
    for (let i = 0; i < 5; i++) {
      const result = await limiter.check("test-key");
      expect(result.allowed).toBe(true);
    }
  });

  it("blocks requests exceeding limit", async () => {
    const limiter = new InMemoryRateLimiter(2, 60000);
    await limiter.check("test-key");
    await limiter.check("test-key");
    const result = await limiter.check("test-key");
    expect(result.allowed).toBe(false);
  });

  it("separate keys are independent", async () => {
    const limiter = new InMemoryRateLimiter(1, 60000);
    await limiter.check("key-a");
    const a2 = await limiter.check("key-a");
    expect(a2.allowed).toBe(false);
    const b1 = await limiter.check("key-b");
    expect(b1.allowed).toBe(true);
  });

  it("window resets after time passes", async () => {
    const limiter = new InMemoryRateLimiter(1, 50);
    await limiter.check("key");
    const blocked = await limiter.check("key");
    expect(blocked.allowed).toBe(false);
    // Wait for window to pass
    await new Promise((r) => setTimeout(r, 60));
    const allowed = await limiter.check("key");
    expect(allowed.allowed).toBe(true);
  });
});

describe("CloudflareRateLimiter", () => {
  it("returns allowed when binding allows", async () => {
    const binding = {
      limit: vi.fn().mockResolvedValue({ allowed: true }),
    };
    const limiter = new CloudflareRateLimiter(binding as any);
    const result = await limiter.check("test-key");
    expect(result.allowed).toBe(true);
    expect(binding.limit).toHaveBeenCalledWith({ key: "test-key" });
  });

  it("returns not allowed when binding blocks", async () => {
    const binding = {
      limit: vi.fn().mockResolvedValue({ allowed: false }),
    };
    const limiter = new CloudflareRateLimiter(binding as any);
    const result = await limiter.check("test-key");
    expect(result.allowed).toBe(false);
  });

  it("fails closed (not allowed) when binding throws", async () => {
    const binding = {
      limit: vi.fn().mockRejectedValue(new Error("binding error")),
    };
    const limiter = new CloudflareRateLimiter(binding as any);
    const result = await limiter.check("test-key");
    expect(result.allowed).toBe(false);
  });
});
