import { fail, json, readJson, withApi } from "@/lib/http";
import { DecisionBodySchema, IdSchema } from "@/lib/schemas";
import { getDesk } from "@/lib/store";

export const dynamic = "force-dynamic";

export function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  return withApi(request, "write", async () => {
    const { id } = await context.params;
    if (!IdSchema.safeParse(id).success) return fail("That id is not valid.");
    const body = await readJson(request, DecisionBodySchema);
    if (body instanceof Response) return body;
    const result = await (await getDesk()).decide({ ...body, id });
    return json({
      request: result.request,
      notionMocked: result.notionMocked,
      notionError: result.notionError,
    });
  });
}
