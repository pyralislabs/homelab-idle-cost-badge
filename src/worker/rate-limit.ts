export interface RateLimitResult {
  allowed: boolean;
}

export interface RateLimiter {
  check(key: string): Promise<RateLimitResult>;
}

export class CloudflareRateLimiter implements RateLimiter {
  private binding: any;

  constructor(binding: any) {
    this.binding = binding;
  }

  async check(key: string): Promise<RateLimitResult> {
    try {
      const result = await this.binding.limit({ key });
      return { allowed: result.allowed };
    } catch {
      return { allowed: false };
    }
  }
}

export class InMemoryRateLimiter implements RateLimiter {
  private limits = new Map<string, number[]>();
  private windowMs: number;
  private maxRequests: number;

  constructor(maxRequests: number, windowMs: number) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
  }

  async check(key: string): Promise<RateLimitResult> {
    const now = Date.now();
    const timestamps = this.limits.get(key) ?? [];
    const recent = timestamps.filter((t) => now - t < this.windowMs);
    if (recent.length >= this.maxRequests) {
      this.limits.set(key, recent);
      return { allowed: false };
    }
    recent.push(now);
    this.limits.set(key, recent);
    return { allowed: true };
  }
}
