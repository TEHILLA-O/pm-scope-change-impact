import { PublicError } from "@/lib/errors";
import { FormMapError, mapGoogleForm } from "@/lib/forms";
import { bodyToDraft, ChangeBodySchema, DecideRequestSchema } from "@/lib/schemas";
import { getDesk } from "@/lib/store";

const writeTools = new Set(["submit_change_request", "ingest_google_form", "decide_change_request"]);

export function mcpToolWrites(name: string) {
  return writeTools.has(name);
}

const tools = [
  {
    name: "list_projects",
    description: "List Harbor Pine projects with budget, phase, and published finish.",
    inputSchema: { type: "object", properties: {} },
  },
  {
    name: "list_change_requests",
    description: "List change requests. Optional status filter: incoming, approved, approved_with_conditions, deferred, rejected.",
    inputSchema: {
      type: "object",
      properties: { status: { type: "string" }, projectId: { type: "string" } },
    },
  },
  {
    name: "get_change_request",
    description: "Read one change request with impact, risk, recommendation, and the audit trail.",
    inputSchema: {
      type: "object",
      properties: { id: { type: "string" } },
      required: ["id"],
    },
  },
  {
    name: "submit_change_request",
    description: "Submit a change request and run impact, risk, and recommendation.",
    inputSchema: { type: "object" },
  },
  {
    name: "ingest_google_form",
    description: "Accept a Google Forms style payload and run the same pipeline.",
    inputSchema: { type: "object" },
  },
  {
    name: "decide_change_request",
    description: "Record an approval decision. This does not send Slack or email.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string" },
        decision: { type: "string", enum: ["approve", "approve_with_conditions", "defer", "reject"] },
        actor: { type: "string" },
        note: { type: "string" },
      },
      required: ["id", "decision", "actor", "note"],
    },
  },
  {
    name: "list_audit_log",
    description: "Read the decision audit log.",
    inputSchema: {
      type: "object",
      properties: { requestId: { type: "string" } },
    },
  },
];

async function callTool(name: string, args: Record<string, unknown>) {
  const desk = await getDesk();
  if (name === "list_projects") {
    return desk.projects().map((project) => ({
      id: project.id,
      code: project.code,
      name: project.name,
      client: project.client,
      phase: project.phase,
      baselineEnd: project.baselineEnd,
      budgetApproved: project.budgetApproved,
      budgetSpent: project.budgetSpent,
      contingency: project.contingency,
    }));
  }
  if (name === "list_change_requests") {
    const status = typeof args.status === "string" ? args.status : undefined;
    const projectId = typeof args.projectId === "string" ? args.projectId : undefined;
    return desk.requests({ status, projectId }).map((request) => ({
      id: request.id,
      reference: request.reference,
      title: request.title,
      projectId: request.projectId,
      status: request.status,
      recommendation: request.recommendation.kind,
      overallScore: request.impact.overallScore,
      createdAt: request.createdAt,
    }));
  }
  if (name === "get_change_request") {
    const id = String(args.id ?? "");
    const request = desk.request(id);
    if (!request) throw new Error("That change request is not on the desk.");
    return {
      request,
      audit: desk.audit(request.id),
      drafts: desk.drafts(request.id),
    };
  }
  if (name === "submit_change_request") {
    const parsed = ChangeBodySchema.safeParse(args);
    if (!parsed.success) throw new Error("Check the change fields and try again.");
    return desk.submit(bodyToDraft(parsed.data));
  }
  if (name === "ingest_google_form") {
    const draft = mapGoogleForm(args, desk.projects(), desk.people());
    return desk.submit(draft);
  }
  if (name === "decide_change_request") {
    const parsed = DecideRequestSchema.safeParse(args);
    if (!parsed.success) throw new Error("Add a short note before recording the decision.");
    return desk.decide(parsed.data);
  }
  if (name === "list_audit_log") {
    const requestId = typeof args.requestId === "string" ? args.requestId : undefined;
    return desk.audit(requestId);
  }
  throw new Error("Unknown tool.");
}

export async function handleMcp(body: unknown) {
  const message = (body ?? {}) as {
    id?: string | number | null;
    method?: string;
    params?: { name?: string; arguments?: Record<string, unknown> };
  };
  const id = message.id ?? null;
  const method = message.method ?? "";

  if (method === "initialize") {
    return {
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: { name: "scope-change-impact", version: "1.0.0" },
      },
    };
  }

  if (method === "tools/list") {
    return { jsonrpc: "2.0", id, result: { tools } };
  }

  if (method === "tools/call") {
    try {
      const name = message.params?.name ?? "";
      const args = message.params?.arguments ?? {};
      const data = await callTool(name, args);
      return {
        jsonrpc: "2.0",
        id,
        result: {
          content: [{ type: "text", text: JSON.stringify(data) }],
        },
      };
    } catch (error) {
      const text =
        error instanceof PublicError || error instanceof FormMapError
          ? error.message
          : "The tool failed.";
      return {
        jsonrpc: "2.0",
        id,
        result: {
          isError: true,
          content: [{ type: "text", text }],
        },
      };
    }
  }

  if (method === "notifications/initialized" || method === "ping") {
    return { jsonrpc: "2.0", id, result: {} };
  }

  return {
    jsonrpc: "2.0",
    id,
    error: { code: -32601, message: "Method not found." },
  };
}
