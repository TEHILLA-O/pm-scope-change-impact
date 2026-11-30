import { schedulePlan } from "@/lib/critical-path";
import { fail, withApi } from "@/lib/http";
import { IdSchema } from "@/lib/schemas";
import { getDesk } from "@/lib/store";

export const dynamic = "force-dynamic";

export function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  return withApi(request, "public", async () => {
    const { id } = await context.params;
    if (!IdSchema.safeParse(id).success) return fail("That id is not valid.");
    const desk = await getDesk();
    const project = desk.project(id);
    if (!project) return fail("That project is not on the desk.", 404);
    return { project, plan: schedulePlan(project.tasks), requests: desk.requests({ projectId: project.id }) };
  });
}
