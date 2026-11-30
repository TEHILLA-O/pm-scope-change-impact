import { schedulePlan } from "@/lib/critical-path";
import { fail, guard, json } from "@/lib/http";
import { getDesk } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const blocked = guard(request);
  if (blocked) return blocked;
  const { id } = await context.params;
  const project = getDesk().project(id);
  if (!project) return fail("That project is not on the desk.", 404);
  const plan = schedulePlan(project.tasks);
  const requests = getDesk().requests({ projectId: project.id });
  return json({ project, plan, requests });
}
