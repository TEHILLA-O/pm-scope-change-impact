import { randomUUID } from "crypto";
import { fetchRetry } from "@/lib/net";

export function sentryEnabled() {
  return Boolean(process.env.SENTRY_DSN);
}

export async function captureException(error: unknown, context: Record<string, string> = {}) {
  const dsn = process.env.SENTRY_DSN;
  if (!dsn) return;
  try {
    const url = new URL(dsn);
    const projectId = url.pathname.replace(/\//g, "");
    if (!url.username || !projectId) return;
    const endpoint = `${url.protocol}//${url.host}/api/${projectId}/envelope/`;
    const eventId = randomUUID().replace(/-/g, "");
    const message = error instanceof Error ? error.message : "Unknown error";
    const header = JSON.stringify({ event_id: eventId, dsn, sent_at: new Date().toISOString() });
    const item = JSON.stringify({ type: "event" });
    const payload = JSON.stringify({
      event_id: eventId,
      timestamp: Date.now() / 1000,
      platform: "node",
      level: "error",
      message: { formatted: message },
      exception: {
        values: [
          {
            type: error instanceof Error ? error.name : "Error",
            value: message,
          },
        ],
      },
      tags: context,
    });
    await fetchRetry(
      endpoint,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-sentry-envelope",
          "X-Sentry-Auth": `Sentry sentry_version=7, sentry_key=${url.username}`,
        },
        body: `${header}\n${item}\n${payload}`,
      },
      { tries: 1, timeoutMs: 4000 },
    );
  } catch {
    // Observability must not break the request.
  }
}
