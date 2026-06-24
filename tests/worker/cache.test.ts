import { describe, it, expect, vi } from "vitest";
import { CloudflareCacheStore } from "../../src/worker/cache.js";

describe("Cache store", () => {
  it("CloudflareCacheStore get returns undefined for miss", async () => {
    const mockCache = {
      match: vi.fn().mockResolvedValue(undefined),
    };
    const mockCaches = { default: mockCache };
    const store = new CloudflareCacheStore(mockCaches as any);
    const result = await store.get("https://example.com/key");
    expect(result).toBeUndefined();
  });

  it("CloudflareCacheStore get returns response for hit", async () => {
    const cachedResponse = new Response("cached-svg");
    const mockCache = {
      match: vi.fn().mockResolvedValue(cachedResponse),
    };
    const mockCaches = { default: mockCache };
    const store = new CloudflareCacheStore(mockCaches as any);
    const result = await store.get("https://example.com/key");
    expect(result).toBeDefined();
    expect(await result!.text()).toBe("cached-svg");
  });

  it("CloudflareCacheStore put stores response", async () => {
    const putMock = vi.fn().mockResolvedValue(undefined);
    const mockCache = { put: putMock, match: vi.fn() };
    const mockCaches = { default: mockCache };
    const store = new CloudflareCacheStore(mockCaches as any);
    const response = new Response("svg-content");
    await store.put("https://example.com/key", response);
    expect(putMock).toHaveBeenCalledOnce();
  });
});
