import { describe, it, expect, vi, beforeAll } from "vitest";
import workerEntry from "../../src/worker/worker.js";

// Mock global caches for Worker tests in Node.js
beforeAll(() => {
  if (typeof (globalThis as any).caches === "undefined") {
    const mockCache: any = {
      match: vi.fn(),
      put: vi.fn(),
    };
    (globalThis as any).caches = { default: mockCache };
  }
});

describe("Worker entry", () => {
  it("exports a fetch handler", () => {
    expect(workerEntry).toBeDefined();
    expect(typeof workerEntry.fetch).toBe("function");
  });

  it("returns 503 when RATE_LIMITER binding is missing", async () => {
    const req = new Request("https://badge.example.com/v1/badge.svg?watts=25&rate=0.16");
    const res = await workerEntry.fetch(req, {} as any);
    expect(res.status).toBe(503);
    const body = await res.json();
    expect(body.error.code).toBe("SERVICE_UNAVAILABLE");
  });

  it("delegates to handleRequest when binding present", async () => {
    const mockLimiter = {
      limit: vi.fn().mockResolvedValue({ allowed: true }),
    };
    const req = new Request("https://badge.example.com/v1/badge.svg?watts=25&rate=0.16", {
      headers: { "CF-Connecting-IP": "127.0.0.1" },
    });
    const env = { RATE_LIMITER: mockLimiter as any };
    const res = await workerEntry.fetch(req, env);
    expect(res.status).toBe(200);
  });
});
