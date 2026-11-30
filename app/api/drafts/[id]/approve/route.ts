import { sessionFromRequest } from "@/lib/auth";
import { fail, readJson, withApi } from "@/lib/http";
import { IdSchema, ReleaseDraftSchema } from "@/lib/schemas";
import { getDesk } from "@/lib/store";

export const dynamic = "force-dynamic";

export function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  return withApi(request, "write", async () => {
    const { id } = await context.params;
    if (!IdSchema.safeParse(id).success) return fail("That id is not valid.");
    const body = await readJson(request, ReleaseDraftSchema);
    if (body instanceof Response) return body;
    const session = sessionFromRequest(request);
    const actor = body.actor?.trim() || session?.name || "API";
    const draft = await (await getDesk()).releaseDraft(id, actor);
    return { draft };
  });
}
