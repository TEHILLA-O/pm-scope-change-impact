import { guard, json } from "@/lib/http";
import { getDesk } from "@/lib/store";

export const dynamic = "force-dynamic";

export function GET(request: Request) {
  const blocked = guard(request);
  if (blocked) return blocked;
  const requestId = new URL(request.url).searchParams.get("requestId") ?? undefined;
  return json({ drafts: getDesk().drafts(requestId) });
}
