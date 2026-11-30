const secretKeys = new Set([
  "password",
  "authorization",
  "token",
  "secret",
  "cookie",
  "dsn",
  "database_url",
  "api_key",
  "apikey",
]);

function scrub(fields: Record<string, unknown>) {
  const clean: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(fields)) {
    if (secretKeys.has(key.toLowerCase())) continue;
    clean[key] = value;
  }
  return clean;
}

export function log(level: "info" | "warn" | "error", msg: string, fields: Record<string, unknown> = {}) {
  const line = JSON.stringify({
    ts: new Date().toISOString(),
    level,
    msg,
    ...scrub(fields),
  });
  if (level === "error") console.error(line);
  else console.log(line);
}
