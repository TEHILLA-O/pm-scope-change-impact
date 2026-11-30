import "server-only";

export function json(data: unknown, status = 200) {
  return Response.json(data, { status });
}

export function fail(message: string, status = 400) {
  return json({ error: message }, status);
}

export function guard(request: Request): Response | null {
  const token = process.env.DESK_API_TOKEN;
  if (!token) return null;
  if (request.headers.get("authorization") === `Bearer ${token}`) return null;
  return fail("Unauthorized", 401);
}

export function webhookGuard(request: Request): Response | null {
  const blocked = guard(request);
  if (blocked) return blocked;
  const secret = process.env.GOOGLE_FORMS_WEBHOOK_SECRET;
  if (!secret) return null;
  if (request.headers.get("x-webhook-secret") === secret) return null;
  return fail("Unauthorized", 401);
}
