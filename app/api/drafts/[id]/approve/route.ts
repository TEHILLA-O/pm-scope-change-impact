import { fail, guard, json } from "@/lib/http";
import { getDesk } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const blocked = guard(request);
  if (blocked) return blocked;
  const { id } = await context.params;
  let actor = "Amira Solano";
  try {
    const body = (await request.json()) as { actor?: string };
    if (body.actor && body.actor.trim().length >= 2) actor = body.actor.trim();
  } catch {
    // An empty body still releases the draft for the default actor.
  }
  try {
    const draft = await getDesk().releaseDraft(id, actor);
    return json({ draft });
  } catch (error) {
    const message = error instanceof Error ? error.message : "The draft could not be released.";
    const status = message.includes("not on the desk") ? 404 : 400;
    return fail(message, status);
  }
}
