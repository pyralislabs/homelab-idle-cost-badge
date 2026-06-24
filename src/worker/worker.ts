import { handleRequest } from "./handler.js";
import { CloudflareCacheStore } from "./cache.js";
import { CloudflareRateLimiter } from "./rate-limit.js";

interface WorkerEnv {
  RATE_LIMITER?: any;
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const cacheStore = new CloudflareCacheStore(caches);

    let limiter: CloudflareRateLimiter;
    if (env.RATE_LIMITER) {
      limiter = new CloudflareRateLimiter(env.RATE_LIMITER);
    } else {
      return new Response(
        JSON.stringify({
          schemaVersion: 1,
          error: { code: "SERVICE_UNAVAILABLE", message: "Rate limiting unavailable.", issues: [] },
        }),
        { status: 503, headers: { "Content-Type": "application/json; charset=utf-8" } },
      );
    }

    return handleRequest(request, env, limiter, cacheStore);
  },
};
