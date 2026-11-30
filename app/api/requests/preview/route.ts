import { analyzeChange } from "@/lib/analyze";
import { fail, readJson, withApi } from "@/lib/http";
import { bodyToDraft, ChangeBodySchema } from "@/lib/schemas";
import { getDesk } from "@/lib/store";

export const dynamic = "force-dynamic";

export function POST(request: Request) {
  return withApi(request, "public", async () => {
    const body = await readJson(request, ChangeBodySchema);
    if (body instanceof Response) return body;
    const draft = bodyToDraft(body);
    const desk = await getDesk();
    const project = desk.project(draft.projectId);
    if (!project) return fail("That project is not on the desk.", 404);
    const facts = analyzeChange(project, desk.projects(), desk.people(), draft.effects);
    return {
      saved: false,
      recommendation: facts.recommendation.kind,
      summary: facts.recommendation.summary,
      overallScore: facts.impact.overallScore,
      scopePercent: facts.impact.scopePercent,
      costPercent: facts.impact.costPercent,
      resourcePercent: facts.impact.resourcePercent,
      scheduleDeltaDays: facts.impact.scheduleDeltaDays,
      conditions: facts.recommendation.conditions,
    };
  });
}
