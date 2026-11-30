import { describe, expect, it } from "vitest";
import { ChangeBodySchema, ClientErrorSchema, DecisionBodySchema, RequestListQuery } from "@/lib/schemas";

const validChange = {
  projectId: "meridian",
  title: "Add a client portal",
  description: "The client wants a portal for approvals and file sharing.",
  type: "scope",
  requestedBy: "Helen Cho",
  requesterRole: "Client",
  priority: "medium",
  estimatedCost: 1000,
  addedDeliverables: [],
  taskExtensions: [],
  addedTasks: [],
  relink: [],
  extraWeeklyHours: [],
};

describe("request validation", () => {
  it("accepts a complete change and rejects a short title", () => {
    expect(ChangeBodySchema.safeParse(validChange).success).toBe(true);
    expect(ChangeBodySchema.safeParse({ ...validChange, title: "Short" }).success).toBe(false);
    expect(ChangeBodySchema.safeParse({ ...validChange, estimatedCost: -1 }).success).toBe(false);
  });

  it("rejects an unknown decision and a bad status filter", () => {
    expect(
      DecisionBodySchema.safeParse({ decision: "approve", actor: "Amira Solano", note: "Ship the extra week." }).success,
    ).toBe(true);
    expect(
      DecisionBodySchema.safeParse({ decision: "maybe", actor: "Amira Solano", note: "Ship the extra week." }).success,
    ).toBe(false);
    expect(RequestListQuery.safeParse({ status: "incoming" }).success).toBe(true);
    expect(RequestListQuery.safeParse({ status: "nope" }).success).toBe(false);
  });

  it("caps client error text", () => {
    expect(ClientErrorSchema.safeParse({ message: "A page failed to render." }).success).toBe(true);
    expect(ClientErrorSchema.safeParse({ message: "x".repeat(400) }).success).toBe(false);
  });
});
