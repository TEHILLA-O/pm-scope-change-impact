import type {
  NarrativeSource,
  Priority,
  RecommendationKind,
  RequestStatus,
  RequestType,
  RiskLevel,
} from "@/lib/types";

export const recommendationLabel: Record<RecommendationKind, string> = {
  approve: "Approve",
  approve_with_conditions: "Approve with conditions",
  defer: "Defer",
  reject: "Reject",
};

export const statusLabel: Record<RequestStatus, string> = {
  incoming: "Incoming",
  approved: "Approved",
  approved_with_conditions: "Approved with conditions",
  deferred: "Deferred",
  rejected: "Rejected",
};

export const typeLabel: Record<RequestType, string> = {
  scope: "Scope",
  budget: "Budget",
  timeline: "Timeline",
  resource: "Resources",
  mixed: "Mixed",
};

export const priorityLabel: Record<Priority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
  urgent: "Urgent",
};

export const riskLabel: Record<RiskLevel, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
};

export const sourceLabel: Record<NarrativeSource, string> = {
  rules: "Studio rules",
  gemini: "Gemini",
  groq: "Groq",
  openai: "OpenAI",
};

export const sourceChannelLabel = {
  web_form: "Web form",
  google_forms: "Google Forms",
  seed: "Sample desk",
} as const;

export function decisionStatus(kind: RecommendationKind): RequestStatus {
  if (kind === "approve") return "approved";
  if (kind === "approve_with_conditions") return "approved_with_conditions";
  if (kind === "defer") return "deferred";
  return "rejected";
}
