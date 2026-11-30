import { fail, json, queryValues, readJson, withApi } from "@/lib/http";
import { bodyToDraft, ChangeBodySchema, RequestListQuery } from "@/lib/schemas";
import { getDesk } from "@/lib/store";

export const dynamic = "force-dynamic";

export function GET(request: Request) {
  return withApi(request, "public", async () => {
    const parsed = RequestListQuery.safeParse(queryValues(request));
    if (!parsed.success) return fail("Check the query and try again.");
    const desk = await getDesk();
    return { requests: desk.requests(parsed.data) };
  });
}

export function POST(request: Request) {
  return withApi(request, "write", async () => {
    const body = await readJson(request, ChangeBodySchema);
    if (body instanceof Response) return body;
    const created = await (await getDesk()).submit(bodyToDraft(body));
    return json({ request: created }, 201);
  });
}
