import { integrationStatus } from "@/lib/env";
import { json } from "@/lib/http";
import { getDesk } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET() {
  const status = integrationStatus();
  let storage: "demo" | "postgres" | "error" = status.storage;
  try {
    await getDesk();
  } catch {
    storage = "error";
  }
  const ok = storage !== "error";
  return json(
    {
      ok,
      product: "Scope Change Impact Analysis",
      storage,
      auth: status.auth,
      apiKey: status.apiKey,
      ai: status.ai,
      notion: status.notion ? "live" : "demo",
      slack: status.slack ? "live" : "demo",
      gmail: status.gmail ? "live" : "demo",
      sheets: status.sheets ? "live" : "demo",
      sentry: status.sentry ? "live" : "off",
      cors: status.cors,
    },
    ok ? 200 : 503,
  );
}
