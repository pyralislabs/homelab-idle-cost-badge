import type { BadgeColor } from "../core/types.js";
import { calculateIdleCost } from "../core/calculate.js";
import { normalizeBadgeOptions } from "../core/normalize.js";
import { renderBadge } from "../core/render.js";
import { InputValidationError } from "../core/errors.js";
import { HEADERS, corsHeaders } from "./http.js";
import type { RateLimiter } from "./rate-limit.js";
import type { CacheStore } from "./cache.js";

const SUPPORTED_METHODS = ["GET", "HEAD", "OPTIONS"];
const BADGE_PATH = "/v1/badge.svg";
const HEALTH_PATH = "/healthz";
const MAX_URL_BYTES = 2048;
const MAX_QUERY_ENTRIES = 5;
const ALLOWED_QUERY_KEYS = new Set(["watts", "rate", "currency", "label", "color"]);

type ErrorCode =
  | "INVALID_REQUEST"
  | "INVALID_INPUT"
  | "NOT_FOUND"
  | "RATE_LIMITED"
  | "SERVICE_UNAVAILABLE"
  | "INTERNAL_ERROR";

const CANONICAL_QUERY_ORDER = ["color", "currency", "label", "rate", "watts"];

async function sha256Hex(data: string): Promise<string> {
  const encoder = new TextEncoder();
  const hash = await crypto.subtle.digest("SHA-256", encoder.encode(data));
  const hex = Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  return hex;
}

function buildErrorBody(
  code: ErrorCode,
  message: string,
  issues?: { field: string; message: string }[],
): string {
  return JSON.stringify({
    schemaVersion: 1,
    error: {
      code,
      message,
      issues: issues ?? [],
    },
  });
}

function buildCanonicalCacheKey(params: Record<string, string>): string {
  const parts: string[] = [];
  for (const key of CANONICAL_QUERY_ORDER) {
    if (params[key] !== undefined) {
      parts.push(`${key}=${encodeURIComponent(params[key])}`);
    }
  }
  return `/v1/badge.svg?${parts.join("&")}`;
}

interface QueryError {
  code: ErrorCode;
  issues: { field: string; message: string }[];
}

type QueryResult = Record<string, string> | QueryError;

function isQueryError(result: QueryResult): result is QueryError {
  return "code" in result;
}

function parseQuery(url: URL): QueryResult {
  const entries = [...url.searchParams.entries()];

  if (entries.length > MAX_QUERY_ENTRIES) {
    return {
      code: "INVALID_REQUEST" as ErrorCode,
      issues: [{ field: "_query", message: "Too many query parameters." }],
    };
  }

  const seen = new Set<string>();
  const params: Record<string, string> = {};

  for (const [key, value] of entries) {
    if (!ALLOWED_QUERY_KEYS.has(key)) {
      return {
        code: "INVALID_REQUEST" as ErrorCode,
        issues: [{ field: key, message: "Unknown parameter." }],
      };
    }
    if (seen.has(key)) {
      return {
        code: "INVALID_REQUEST" as ErrorCode,
        issues: [{ field: key, message: "Duplicate parameter." }],
      };
    }
    seen.add(key);
    params[key] = value;
  }

  return params;
}

interface Env {
  RATE_LIMITER?: any;
}

export async function handleRequest(
  request: Request,
  env: Env,
  limiter: RateLimiter,
  cacheStore: CacheStore,
): Promise<Response> {
  try {
    const url = new URL(request.url);
    const method = request.method;

    if (url.pathname === HEALTH_PATH) {
      if (method !== "GET" && method !== "HEAD") {
        return new Response(buildErrorBody("INVALID_REQUEST", "Method not allowed.", []), {
          status: 405,
          headers: { "Content-Type": HEADERS.CONTENT_TYPE_JSON, Allow: "GET, HEAD" },
        });
      }
      return new Response(JSON.stringify({ status: "ok" }), {
        status: 200,
        headers: { "Content-Type": "application/json; charset=utf-8" },
      });
    }

    if (url.pathname !== BADGE_PATH) {
      return new Response(buildErrorBody("NOT_FOUND", "Not found.", []), {
        status: 404,
        headers: { "Content-Type": HEADERS.CONTENT_TYPE_JSON },
      });
    }

    if (!SUPPORTED_METHODS.includes(method)) {
      return new Response(buildErrorBody("INVALID_REQUEST", "Method not allowed.", []), {
        status: 405,
        headers: {
          "Content-Type": HEADERS.CONTENT_TYPE_JSON,
          Allow: "GET, HEAD, OPTIONS",
        },
      });
    }

    if (method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: corsHeaders(),
      });
    }

    // Check for body on GET/HEAD
    const text = await request.text();
    if (text.length > 0) {
      return new Response(buildErrorBody("INVALID_REQUEST", "Request body not allowed.", []), {
        status: 400,
        headers: { "Content-Type": HEADERS.CONTENT_TYPE_JSON },
      });
    }

    if (request.url.length > MAX_URL_BYTES) {
      return new Response(buildErrorBody("INVALID_REQUEST", "URL too long.", []), {
        status: 400,
        headers: { "Content-Type": HEADERS.CONTENT_TYPE_JSON },
      });
    }

    const queryResult = parseQuery(url);
    if (isQueryError(queryResult)) {
      return new Response(
        buildErrorBody(queryResult.code, "Request validation failed.", queryResult.issues),
        { status: 400, headers: { "Content-Type": HEADERS.CONTENT_TYPE_JSON } },
      );
    }

    const params = queryResult;

    const cfConnectingIp = request.headers.get("CF-Connecting-IP");
    if (!cfConnectingIp) {
      return new Response(buildErrorBody("SERVICE_UNAVAILABLE", "Rate limiting unavailable.", []), {
        status: 503,
        headers: { "Content-Type": HEADERS.CONTENT_TYPE_JSON },
      });
    }

    const rateLimitKey = `badge:${cfConnectingIp}`;
    const rateResult = await limiter.check(rateLimitKey);
    if (!rateResult.allowed) {
      return new Response(buildErrorBody("RATE_LIMITED", "Rate limit exceeded.", []), {
        status: 429,
        headers: {
          "Content-Type": HEADERS.CONTENT_TYPE_JSON,
          "Retry-After": "60",
        },
      });
    }

    const idleWatts = Number(params.watts);
    const ratePerKwh = Number(params.rate);

    let normalized: ReturnType<typeof normalizeBadgeOptions>;
    try {
      normalized = normalizeBadgeOptions({
        idleWatts,
        ratePerKwh,
        currency: params.currency,
        label: params.label,
        color: params.color as BadgeColor | undefined,
      });
    } catch (err) {
      if (err instanceof InputValidationError) {
        const issues = err.issues.map((i) => ({ field: i.field, message: i.message }));
        return new Response(buildErrorBody("INVALID_INPUT", "Request validation failed.", issues), {
          status: 400,
          headers: { "Content-Type": HEADERS.CONTENT_TYPE_JSON },
        });
      }
      throw err;
    }

    const cacheParams: Record<string, string> = {
      watts: params.watts,
      rate: params.rate,
      currency: normalized.currency,
      label: normalized.label,
      color: normalized.color,
    };
    const cacheKey = buildCanonicalCacheKey(cacheParams);

    if (method === "GET") {
      const cached = await cacheStore.get(cacheKey);
      if (cached) {
        const ifNoneMatch = request.headers.get("If-None-Match");
        const etag = cached.headers.get("ETag");
        if (ifNoneMatch && etag && ifNoneMatch === etag) {
          return new Response(null, { status: 304 });
        }
        return cached;
      }
    }

    const result = calculateIdleCost({
      idleWatts: normalized.idleWatts,
      ratePerKwh: normalized.ratePerKwh,
      hoursPerYear: 8760,
      currency: normalized.currency,
    });

    const svg = renderBadge(normalized);
    const etag = `"${await sha256Hex(svg)}"`;

    const responseHeaders: Record<string, string> = {
      "Content-Type": HEADERS.CONTENT_TYPE_SVG,
      "Cache-Control": HEADERS.CACHE_CONTROL,
      "Content-Security-Policy": HEADERS.CSP,
      "Cross-Origin-Resource-Policy": HEADERS.CORS,
      ETag: etag,
      "X-Content-Type-Options": HEADERS.NOSNIFF,
      "Access-Control-Allow-Origin": "*",
    };

    if (method === "GET") {
      const response = new Response(svg, { status: 200, headers: responseHeaders });
      await cacheStore.put(cacheKey, response.clone());
      return response;
    }

    return new Response(null, { status: 200, headers: responseHeaders });
  } catch (err) {
    return new Response(buildErrorBody("INTERNAL_ERROR", "An unexpected error occurred.", []), {
      status: 500,
      headers: { "Content-Type": HEADERS.CONTENT_TYPE_JSON },
    });
  }
}
