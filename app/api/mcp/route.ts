import { allows, authConfigured, sessionFromRequest } from "@/lib/auth";
import { authorizeWrite, json, limitRequest, readJson, safeError } from "@/lib/http";
import { handleMcp, mcpToolWrites } from "@/lib/mcp";
import { McpMessageSchema } from "@/lib/schemas";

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
  try {
    const limited = limitRequest(request, "mcp", 30);
    if (limited) return limited;
    if (process.env.DESK_API_TOKEN) {
      const auth = await authorizeWrite(request);
      if (auth instanceof Response) return auth;
    }
    const body = await readJson(request, McpMessageSchema);
    if (body instanceof Response) return body;
    const params = (body.params ?? {}) as { name?: string };
    if (body.method === "tools/call" && params.name && mcpToolWrites(params.name) && !process.env.DESK_API_TOKEN) {
      const session = sessionFromRequest(request);
      const allowed = session ? allows(session.role, "write") : false;
      if (!allowed) {
        return json({
          jsonrpc: "2.0",
          id: body.id ?? null,
          result: {
            isError: true,
            content: [
              {
                type: "text",
                text: authConfigured()
                  ? "Sign in or set an API key before writing."
                  : "This public demo is read only.",
              },
            ],
          },
        });
      }
    }
    return json(await handleMcp(body));
  } catch (error) {
    return safeError(error);
  }
}
