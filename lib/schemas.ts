import { z } from "zod";

export const RequestTypeSchema = z.enum(["scope", "budget", "timeline", "resource", "mixed"]);
export const PrioritySchema = z.enum(["low", "medium", "high", "urgent"]);
export const DecisionSchema = z.enum([
  "approve",
  "approve_with_conditions",
  "defer",
  "reject",
]);

const PlanTaskSchema = z.object({
  id: z.string().min(2).max(40),
  name: z.string().min(2).max(80),
  durationDays: z.number().int().positive().max(120),
  predecessors: z.array(z.string()).max(12),
  assigneeId: z.string().min(2),
  effortHours: z.number().nonnegative().max(2000),
});

export const ChangeBodySchema = z.object({
  projectId: z.string().min(2),
  title: z.string().min(8).max(120),
  description: z.string().min(20).max(2000),
  type: RequestTypeSchema,
  requestedBy: z.string().min(2).max(80),
  requesterRole: z.string().min(2).max(80),
  priority: PrioritySchema,
  estimatedCost: z.number().nonnegative().max(5_000_000),
  addedDeliverables: z
    .array(
      z.object({
        name: z.string().min(2).max(80),
        weight: z.number().positive().max(100),
      }),
    )
    .max(8),
  taskExtensions: z
    .array(
      z.object({
        taskId: z.string().min(2),
        extraDays: z.number().int().positive().max(60),
      }),
    )
    .max(8),
  addedTasks: z.array(PlanTaskSchema).max(4),
  relink: z
    .array(
      z.object({
        taskId: z.string().min(2),
        addPredecessors: z.array(z.string().min(2)).min(1).max(6),
      }),
    )
    .max(6),
  extraWeeklyHours: z
    .array(
      z.object({
        personId: z.string().min(2),
        hours: z.number().positive().max(40),
      }),
    )
    .max(8),
  source: z.enum(["web_form", "google_forms", "seed"]).optional(),
  externalRef: z.string().max(120).optional(),
});

export type ChangeBody = z.infer<typeof ChangeBodySchema>;

export const GoogleFormSchema = z.object({
  project: z.string().min(2),
  title: z.string().min(4),
  description: z.string().min(4),
  type: RequestTypeSchema.optional(),
  requestedBy: z.string().min(2),
  requesterRole: z.string().optional(),
  priority: PrioritySchema.optional(),
  estimatedCost: z.coerce.number().nonnegative().optional(),
  scopeWeight: z.coerce.number().nonnegative().optional(),
  newDeliverable: z.string().optional(),
  taskName: z.string().optional(),
  extraDays: z.coerce.number().nonnegative().optional(),
  blocksTask: z.string().optional(),
  person: z.string().optional(),
  extraWeeklyHours: z.coerce.number().nonnegative().optional(),
  submittedAt: z.string().optional(),
  responseId: z.string().optional(),
});

export const DecisionBodySchema = z.object({
  decision: DecisionSchema,
  actor: z.string().min(2).max(80),
  note: z.string().min(8).max(1000),
});

export const DecideRequestSchema = DecisionBodySchema.extend({
  id: z.string().min(2).max(80),
});

export const IdSchema = z.string().min(2).max(80).regex(/^[A-Za-z0-9_ ]+$/);

export const RequestListQuery = z.object({
  status: z.enum(["incoming", "approved", "approved_with_conditions", "deferred", "rejected"]).optional(),
  projectId: z.string().min(1).max(40).optional(),
});

export const AuditQuery = z.object({
  requestId: z.string().min(2).max(80).optional(),
});

export const ReleaseDraftSchema = z.object({
  actor: z.string().min(2).max(80).optional(),
});

export const ClientErrorSchema = z.object({
  message: z.string().min(1).max(300),
});

export const McpMessageSchema = z.object({
  jsonrpc: z.string().max(20).optional(),
  id: z.union([z.string().max(80), z.number(), z.null()]).optional(),
  method: z.string().min(1).max(80),
  params: z.unknown().optional(),
});

export const NarrativeSchema = z.object({
  summary: z.string().min(20).max(400),
  reasons: z.array(z.string().min(10).max(300)).min(2).max(5),
  clientNote: z.string().min(20).max(600),
});

export type Narrative = z.infer<typeof NarrativeSchema>;

export function bodyToDraft(body: ChangeBody) {
  return {
    projectId: body.projectId,
    title: body.title.trim(),
    type: body.type,
    requestedBy: body.requestedBy.trim(),
    requesterRole: body.requesterRole.trim(),
    priority: body.priority,
    source: body.source ?? "web_form",
    externalRef: body.externalRef,
    effects: {
      description: body.description.trim(),
      estimatedCost: body.estimatedCost,
      addedDeliverables: body.addedDeliverables,
      plan: {
        taskExtensions: body.taskExtensions,
        addedTasks: body.addedTasks,
        relink: body.relink,
      },
      extraWeeklyHours: body.extraWeeklyHours,
    },
  } as const;
}
