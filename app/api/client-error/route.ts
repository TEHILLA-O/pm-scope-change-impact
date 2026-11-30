import { log } from "@/lib/log";
import { limitRequest, readJson, withApi } from "@/lib/http";
import { ClientErrorSchema } from "@/lib/schemas";
import { captureException } from "@/lib/sentry";

export const dynamic = "force-dynamic";

export function POST(request: Request) {
  const limited = limitRequest(request, "client-error", 10);
  if (limited) return limited;
  return withApi(request, "public", async () => {
    const body = await readJson(request, ClientErrorSchema);
    if (body instanceof Response) return body;
    log("error", "client render failed", { message: body.message });
    void captureException(new Error(body.message), { source: "browser" });
    return { ok: true };
  });
}
