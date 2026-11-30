import { fail, guard, json } from "@/lib/http";
import { getDesk } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const blocked = guard(request);
  if (blocked) return blocked;
  const { id } = await context.params;
  try {
    const item = await getDesk().reanalyze(id);
    return json({ request: item });
  } catch (error) {
    const message = error instanceof Error ? error.message : "The analysis could not be run again.";
    const status = message.includes("not on the desk") ? 404 : 400;
    return fail(message, status);
  }
}
