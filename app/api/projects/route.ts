import { guard, json } from "@/lib/http";
import { getDesk } from "@/lib/store";

export const dynamic = "force-dynamic";

export function GET(request: Request) {
  const blocked = guard(request);
  if (blocked) return blocked;
  const projects = getDesk().projects().map((project) => ({
    id: project.id,
    code: project.code,
    name: project.name,
    client: project.client,
    summary: project.summary,
    phase: project.phase,
    startDate: project.startDate,
    baselineEnd: project.baselineEnd,
    budgetApproved: project.budgetApproved,
    budgetSpent: project.budgetSpent,
    contingency: project.contingency,
    team: project.team,
  }));
  return json({ projects });
}
