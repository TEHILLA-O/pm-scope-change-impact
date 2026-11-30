import { fail, withApi } from "@/lib/http";
import { IdSchema } from "@/lib/schemas";
import { getDesk } from "@/lib/store";

export const dynamic = "force-dynamic";

export function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  return withApi(request, "write", async () => {
    const { id } = await context.params;
    if (!IdSchema.safeParse(id).success) return fail("That id is not valid.");
    const item = await (await getDesk()).reanalyze(id);
    return { request: item };
  });
}
