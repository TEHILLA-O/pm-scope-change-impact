import { guard, json } from "@/lib/http";
import { handleMcp } from "@/lib/mcp";

export const dynamic = "force-dynamic";

export function GET() {
  return json({
    name: "scope-change-impact",
    transport: "stateless",
    method: "POST",
    protocol: "2024-11-05",
  });
}

export async function POST(request: Request) {
  const blocked = guard(request);
  if (blocked) return blocked;
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error." } }, 400);
  }
  const result = await handleMcp(payload);
  return json(result);
}
