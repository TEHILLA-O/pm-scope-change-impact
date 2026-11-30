import { FormMapError, mapGoogleForm } from "@/lib/forms";
import { fail, json, webhookGuard } from "@/lib/http";
import { getDesk } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const blocked = webhookGuard(request);
  if (blocked) return blocked;
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return fail("The body is not valid JSON.");
  }
  const body = (payload ?? {}) as { answers?: unknown };
  const source = body.answers ?? payload;
  try {
    const desk = getDesk();
    const draft = mapGoogleForm(source, desk.projects(), desk.people());
    const created = await desk.submit(draft);
    return json(
      {
        request: created,
        recommendation: created.recommendation.kind,
        overallScore: created.impact.overallScore,
      },
      201,
    );
  } catch (error) {
    if (error instanceof FormMapError) return fail(error.message, 422);
    const message = error instanceof Error ? error.message : "The form could not be read.";
    return fail(message);
  }
}
