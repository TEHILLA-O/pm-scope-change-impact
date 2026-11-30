import { fail, queryValues, withApi } from "@/lib/http";
import { AuditQuery } from "@/lib/schemas";
import { getDesk } from "@/lib/store";

export const dynamic = "force-dynamic";

export function GET(request: Request) {
  return withApi(request, "public", async () => {
    const parsed = AuditQuery.safeParse(queryValues(request));
    if (!parsed.success) return fail("Check the query and try again.");
    return { drafts: (await getDesk()).drafts(parsed.data.requestId) };
  });
}
