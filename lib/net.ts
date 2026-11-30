import { log } from "@/lib/log";

export async function fetchRetry(
  url: string,
  init: RequestInit = {},
  options: { timeoutMs?: number; tries?: number } = {},
): Promise<Response> {
  const tries = options.tries ?? 2;
  const timeoutMs = options.timeoutMs ?? 8000;
  let last: unknown;
  for (let attempt = 0; attempt < tries; attempt += 1) {
    try {
      const response = await fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
      if (response.status >= 500 && attempt < tries - 1) {
        last = new Error(`status ${response.status}`);
        continue;
      }
      return response;
    } catch (error) {
      last = error;
      if (attempt === tries - 1) {
        let host = "unknown";
        try {
          host = new URL(url).host;
        } catch {
          host = "unknown";
        }
        log("warn", "outbound call failed", { host, attempt: attempt + 1 });
        throw error;
      }
    }
  }
  throw last instanceof Error ? last : new Error("The outbound call failed.");
}
