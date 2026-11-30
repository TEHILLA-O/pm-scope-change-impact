import { integrationStatus } from "@/lib/env";

export const dynamic = "force-dynamic";

export function GET() {
  const status = integrationStatus();
  return Response.json({
    ok: true,
    product: "Scope Change Impact Analysis",
    mode: "demo",
    ai: status.ai,
    notion: status.notion ? "connected" : "mock",
    slack: status.slack ? "connected" : "mock",
    gmail: status.gmail ? "connected" : "mock",
    sheets: status.sheets ? "connected" : "mock",
  });
}
