export type RecommendationKind =
  | "approve"
  | "approve_with_conditions"
  | "defer"
  | "reject";

export type RequestStatus =
  | "incoming"
  | "approved"
  | "approved_with_conditions"
  | "deferred"
  | "rejected";

export type RequestType = "scope" | "budget" | "timeline" | "resource" | "mixed";

export type Priority = "low" | "medium" | "high" | "urgent";

export type RiskLevel = "low" | "medium" | "high";

export type NarrativeSource = "rules" | "gemini" | "groq" | "openai";

export type Person = {
  id: string;
  name: string;
  role: string;
  weeklyCapacityHours: number;
  ratePerHour: number;
};

export type Deliverable = {
  id: string;
  name: string;
  weight: number;
};

export type PlanTask = {
  id: string;
  name: string;
  durationDays: number;
  predecessors: string[];
  assigneeId: string;
  effortHours: number;
};

export type ScheduledTask = PlanTask & {
  es: number;
  ef: number;
  ls: number;
  lf: number;
  slack: number;
  critical: boolean;
};

export type Project = {
  id: string;
  code: string;
  name: string;
  client: string;
  summary: string;
  phase: string;
  startDate: string;
  baselineEnd: string;
  budgetApproved: number;
  budgetSpent: number;
  contingency: number;
  team: { personId: string; weeklyHours: number }[];
  deliverables: Deliverable[];
  tasks: PlanTask[];
};

export type PlanChange = {
  taskExtensions?: { taskId: string; extraDays: number }[];
  addedTasks?: PlanTask[];
  relink?: { taskId: string; addPredecessors: string[] }[];
};

export type ChangeEffects = {
  description: string;
  estimatedCost: number;
  addedDeliverables: { name: string; weight: number }[];
  plan: PlanChange;
  extraWeeklyHours: { personId: string; hours: number }[];
};

export type ChangeDraft = {
  projectId: string;
  title: string;
  type: RequestType;
  requestedBy: string;
  requesterRole: string;
  priority: Priority;
  source: "web_form" | "google_forms" | "seed";
  externalRef?: string;
  effects: ChangeEffects;
};

export type PersonLoad = {
  personId: string;
  name: string;
  role: string;
  capacity: number;
  before: number;
  after: number;
  loadBefore: number;
  loadAfter: number;
  extra: number;
};

export type ImpactAnalysis = {
  scopePercent: number;
  scopeScore: number;
  costDelta: number;
  costPercent: number;
  costScore: number;
  contingencyCovers: boolean;
  contingencyGap: number;
  resourcePercent: number;
  resourceScore: number;
  peakLoad: number;
  peakPerson: string;
  people: PersonLoad[];
  scheduleDeltaDays: number;
  scheduleScore: number;
  baselineDuration: number;
  proposedDuration: number;
  baselineEnd: string;
  proposedEnd: string;
  criticalPathBefore: string[];
  criticalPathAfter: string[];
  criticalNamesBefore: string[];
  criticalNamesAfter: string[];
  slippedTasks: { id: string; name: string; extraDays: number }[];
  addedTaskNames: string[];
  overallScore: number;
  scheduleBefore: ScheduledTask[];
  scheduleAfter: ScheduledTask[];
};

export type RiskAssessment = {
  delivery: RiskLevel;
  cost: RiskLevel;
  resource: RiskLevel;
  scope: RiskLevel;
  notes: {
    delivery: string;
    cost: string;
    resource: string;
    scope: string;
  };
};

export type Recommendation = {
  kind: RecommendationKind;
  summary: string;
  reasons: string[];
  conditions: string[];
  clientNote: string;
  confidence: "low" | "medium" | "high";
  source: NarrativeSource;
};

export type AuditEntry = {
  id: string;
  requestId: string;
  at: string;
  actor: string;
  action: string;
  note: string;
  fromStatus: RequestStatus | null;
  toStatus: RequestStatus;
  notionPageId: string | null;
  notionMocked: boolean;
};

export type DraftMessage = {
  id: string;
  requestId: string;
  channel: "slack" | "email";
  destinationLabel: string;
  destinationId: string;
  subject: string;
  body: string;
  status: "draft" | "sent";
  createdAt: string;
  sentAt: string | null;
  mocked: boolean;
};

export type ChangeRequest = {
  id: string;
  reference: string;
  createdAt: string;
  status: RequestStatus;
  projectId: string;
  title: string;
  type: RequestType;
  requestedBy: string;
  requesterRole: string;
  priority: Priority;
  source: "web_form" | "google_forms" | "seed";
  externalRef?: string;
  effects: ChangeEffects;
  impact: ImpactAnalysis;
  risk: RiskAssessment;
  recommendation: Recommendation;
};

export type SheetRow = {
  id: string;
  at: string;
  reference: string;
  project: string;
  decision: string;
  actor: string;
  mocked: boolean;
};

export type NotionPage = {
  id: string;
  at: string;
  title: string;
  body: string;
  mocked: boolean;
  url: string | null;
};

export type SecurityEvent = {
  id: string;
  at: string;
  actor: string;
  action: string;
  note: string;
};

export type Database = {
  version: 1;
  people: Person[];
  projects: Project[];
  requests: ChangeRequest[];
  audit: AuditEntry[];
  drafts: DraftMessage[];
  sheets: SheetRow[];
  notion: NotionPage[];
  security: SecurityEvent[];
};
