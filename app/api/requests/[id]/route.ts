import { fail, guard, json } from "@/lib/http";
import { getDesk } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const blocked = guard(request);
  if (blocked) return blocked;
  const { id } = await context.params;
  const desk = getDesk();
  const item = desk.request(id);
  if (!item) return fail("That change request is not on the desk.", 404);
  return json({
    request: item,
    audit: desk.audit(item.id),
    drafts: desk.drafts(item.id),
  });
}
