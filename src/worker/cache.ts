const DUMMY_ORIGIN = "https://cache.local";

export interface CacheStore {
  get(key: string): Promise<Response | undefined>;
  put(key: string, response: Response): Promise<void>;
}

export class CloudflareCacheStore implements CacheStore {
  private caches: any;

  constructor(caches: any) {
    this.caches = caches;
  }

  async get(key: string): Promise<Response | undefined> {
    const cache = this.caches.default as Cache;
    const request = new Request(new URL(key, DUMMY_ORIGIN).toString());
    const response = await cache.match(request);
    return response ?? undefined;
  }

  async put(key: string, response: Response): Promise<void> {
    const cache = this.caches.default as Cache;
    const request = new Request(new URL(key, DUMMY_ORIGIN).toString());
    await cache.put(request, response.clone());
  }
}
