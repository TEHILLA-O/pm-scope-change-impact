import { mapGoogleForm } from "@/lib/forms";
import { fail, json, readJson, withApi } from "@/lib/http";
import { GoogleFormSchema } from "@/lib/schemas";
import { getDesk } from "@/lib/store";

export const dynamic = "force-dynamic";

export function POST(request: Request) {
  return withApi(request, "write", async () => {
    const secret = process.env.GOOGLE_FORMS_WEBHOOK_SECRET;
    if (secret && request.headers.get("x-webhook-secret") !== secret) return fail("Unauthorized", 401);
    const body = await readJson(request);
    if (body instanceof Response) return body;
    const payload = (body ?? {}) as { answers?: unknown };
    const parsed = GoogleFormSchema.safeParse(payload.answers ?? body);
    if (!parsed.success) return fail("Check the form fields and try again.");
    const desk = await getDesk();
    const draft = mapGoogleForm(parsed.data, desk.projects(), desk.people());
    const created = await desk.submit(draft);
    return json(
      {
        request: created,
        recommendation: created.recommendation.kind,
        overallScore: created.impact.overallScore,
      },
      201,
    );
  });
}
