import { fail, guard, json } from "@/lib/http";
import { bodyToDraft, ChangeBodySchema } from "@/lib/schemas";
import { getDesk } from "@/lib/store";

export const dynamic = "force-dynamic";

export function GET(request: Request) {
  const blocked = guard(request);
  if (blocked) return blocked;
  const url = new URL(request.url);
  const status = url.searchParams.get("status") ?? undefined;
  const projectId = url.searchParams.get("projectId") ?? undefined;
  return json({ requests: getDesk().requests({ status, projectId }) });
}

export async function POST(request: Request) {
  const blocked = guard(request);
  if (blocked) return blocked;
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return fail("The body is not valid JSON.");
  }
  const parsed = ChangeBodySchema.safeParse(payload);
  if (!parsed.success) return fail("Check the change fields and try again.");
  try {
    const created = await getDesk().submit(bodyToDraft(parsed.data));
    return json({ request: created }, 201);
  } catch (error) {
    const message = error instanceof Error ? error.message : "The desk could not read that change.";
    return fail(message);
  }
}
