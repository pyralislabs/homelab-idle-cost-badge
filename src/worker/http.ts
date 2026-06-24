export const HEADERS = {
  CACHE_CONTROL: "public, max-age=86400, s-maxage=604800",
  CSP: "default-src 'none'; sandbox",
  CORS: "cross-origin",
  NOSNIFF: "nosniff",
  CONTENT_TYPE_SVG: "image/svg+xml; charset=utf-8",
  CONTENT_TYPE_JSON: "application/json; charset=utf-8",
} as const;

export function corsHeaders(): Record<string, string> {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
    "Access-Control-Max-Age": "86400",
  };
}
