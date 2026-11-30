import { fail, withApi } from "@/lib/http";
import { IdSchema } from "@/lib/schemas";
import { getDesk } from "@/lib/store";

export const dynamic = "force-dynamic";

export function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  return withApi(request, "public", async () => {
    const { id } = await context.params;
    if (!IdSchema.safeParse(id).success) return fail("That id is not valid.");
    const desk = await getDesk();
    const item = desk.request(id);
    if (!item) return fail("That change request is not on the desk.", 404);
    return { request: item, audit: desk.audit(item.id), drafts: desk.drafts(item.id) };
  });
}
