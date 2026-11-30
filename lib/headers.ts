export const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

export function securityHeaders(production: boolean) {
  const headers: [string, string][] = [
    ["X-Content-Type-Options", "nosniff"],
    ["Referrer-Policy", "strict-origin-when-cross-origin"],
    ["X-Frame-Options", "DENY"],
    ["Permissions-Policy", "camera=(), microphone=(), geolocation=()"],
    ["Content-Security-Policy", contentSecurityPolicy],
  ];
  if (production) {
    headers.push(["Strict-Transport-Security", "max-age=63072000; includeSubDomains"]);
  }
  return headers;
}

export function allowedOrigins(raw = process.env.CORS_ORIGINS || "") {
  return raw
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function corsHeaders(origin: string | null, allowList: string[]) {
  if (!origin || !allowList.includes(origin)) return [] as [string, string][];
  return [
    ["Access-Control-Allow-Origin", origin],
    ["Vary", "Origin"],
    ["Access-Control-Allow-Methods", "GET, POST, OPTIONS"],
    ["Access-Control-Allow-Headers", "Content-Type, Authorization, x-webhook-secret"],
    ["Access-Control-Max-Age", "600"],
  ] as [string, string][];
}
