import { withApi } from "@/lib/http";
import { getDesk } from "@/lib/store";

export const dynamic = "force-dynamic";

export function GET(request: Request) {
  return withApi(request, "public", async () => {
    const projects = (await getDesk()).projects().map((project) => ({
      id: project.id,
      code: project.code,
      name: project.name,
      client: project.client,
      phase: project.phase,
      baselineEnd: project.baselineEnd,
      budgetApproved: project.budgetApproved,
      budgetSpent: project.budgetSpent,
      contingency: project.contingency,
    }));
    return { projects };
  });
}
