import { fail, guard, json } from "@/lib/http";
import { DecideRequestSchema } from "@/lib/schemas";
import { getDesk } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const blocked = guard(request);
  if (blocked) return blocked;
  const { id } = await context.params;
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return fail("The body is not valid JSON.");
  }
  const parsed = DecideRequestSchema.safeParse({ ...(payload as object), id });
  if (!parsed.success) return fail("Add a short note before recording the decision.");
  try {
    const result = await getDesk().decide(parsed.data);
    return json({
      request: result.request,
      notionMocked: result.notionMocked,
      notionError: result.notionError,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "The decision could not be recorded.";
    const status = message.includes("not on the desk") ? 404 : 400;
    return fail(message, status);
  }
}
