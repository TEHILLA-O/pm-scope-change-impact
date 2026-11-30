import { integrationStatus } from "@/lib/env";
import { withApi } from "@/lib/http";

export const dynamic = "force-dynamic";

export function GET(request: Request) {
  return withApi(request, "public", async () => ({ integrations: integrationStatus() }));
}
