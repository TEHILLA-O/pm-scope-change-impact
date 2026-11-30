import "server-only";

import fs from "fs";
import path from "path";
import { appendSheetRow } from "@/lib/adapters/sheets";
import { sendGmail } from "@/lib/adapters/gmail";
import { saveNotionPage } from "@/lib/adapters/notion";
import { sendSlack } from "@/lib/adapters/slack";
import { narrate } from "@/lib/ai/narrate";
import { analyzeChange } from "@/lib/analyze";
import { integrationStatus } from "@/lib/env";
import { decisionStatus, statusLabel } from "@/lib/labels";
import { buildDatabase } from "@/lib/seed";
import type {
  AuditEntry,
  ChangeDraft,
  ChangeRequest,
  Database,
  DraftMessage,
  RecommendationKind,
} from "@/lib/types";

const STAMP = "seed1";
const FILE = path.join(process.cwd(), ".data", "store.json");

type Persisted = Database & { stamp: string };

const globalStore = globalThis as unknown as { __scopeDesk?: Persisted };

function persist(db: Persisted) {
  try {
    fs.mkdirSync(path.dirname(FILE), { recursive: true });
    fs.writeFileSync(FILE, JSON.stringify(db));
  } catch {
    // A read only server keeps the log in memory for this process only.
  }
}

function fresh(): Persisted {
  return { ...buildDatabase(), stamp: STAMP };
}

function load(): Persisted {
  if (process.env.SCOPE_STORE === "memory") return fresh();
  try {
    if (fs.existsSync(FILE)) {
      const parsed = JSON.parse(fs.readFileSync(FILE, "utf8")) as Persisted;
      if (parsed?.version === 1 && parsed.stamp === STAMP && Array.isArray(parsed.requests)) {
        return parsed;
      }
    }
  } catch {
    // Fall through to the sample desk.
  }
  const db = fresh();
  persist(db);
  return db;
}

function database(): Persisted {
  if (!globalStore.__scopeDesk) globalStore.__scopeDesk = load();
  return globalStore.__scopeDesk;
}

function projectOrThrow(projectId: string) {
  const project = database().projects.find((item) => item.id === projectId);
  if (!project) throw new Error("That project is not on the desk.");
  return project;
}

function requestOrThrow(id: string) {
  const request = database().requests.find((item) => item.id === id || item.reference === id);
  if (!request) throw new Error("That change request is not on the desk.");
  return request;
}

function nextIdentity(db: Database) {
  const numbers = db.requests
    .map((request) => Number(request.reference.replace(/\D/g, "")))
    .filter((value) => Number.isFinite(value));
  const next = Math.max(1800, ...numbers) + 1;
  return { id: `cr_${next}`, reference: `CR ${next}` };
}

function draftPair(request: ChangeRequest, at: string): DraftMessage[] {
  const project = projectOrThrow(request.projectId);
  const email = "studio@harborpine.example";
  return [
    {
      id: `draft_${request.id}_slack_${at.slice(11, 19).replace(/:/g, "")}`,
      requestId: request.id,
      channel: "slack",
      destinationLabel: `${project.name} delivery`,
      destinationId: process.env.SLACK_DEFAULT_CHANNEL || project.id,
      subject: `Decision needed for ${request.reference}`,
      body: `${request.reference} on ${project.name}. ${request.recommendation.clientNote}`,
      status: "draft",
      createdAt: at,
      sentAt: null,
      mocked: true,
    },
    {
      id: `draft_${request.id}_email_${at.slice(11, 19).replace(/:/g, "")}`,
      requestId: request.id,
      channel: "email",
      destinationLabel: request.requestedBy,
      destinationId: email,
      subject: `${request.reference} ${request.title}`,
      body: request.recommendation.clientNote,
      status: "draft",
      createdAt: at,
      sentAt: null,
      mocked: true,
    },
  ];
}

async function attachNarrative(request: ChangeRequest) {
  const project = projectOrThrow(request.projectId);
  request.recommendation = await narrate(
    {
      impact: request.impact,
      risk: request.risk,
      recommendation: request.recommendation,
    },
    { title: request.title, project: project.name },
  );
}

export function getDesk() {
  const db = database();

  return {
    people: () => db.people,
    projects: () => db.projects,
    project: (id: string) => db.projects.find((item) => item.id === id) ?? null,
    requests: (filter?: { status?: string; projectId?: string }) => {
      return db.requests
        .filter((request) => (filter?.status ? request.status === filter.status : true))
        .filter((request) => (filter?.projectId ? request.projectId === filter.projectId : true))
        .slice()
        .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
    },
    request: (id: string) => db.requests.find((item) => item.id === id || item.reference === id) ?? null,
    audit: (requestId?: string) =>
      db.audit
        .filter((entry) => (requestId ? entry.requestId === requestId : true))
        .slice()
        .sort((a, b) => (a.at < b.at ? 1 : -1)),
    drafts: (requestId?: string) =>
      db.drafts.filter((draft) => (requestId ? draft.requestId === requestId : true)),
    notion: () => db.notion.slice().sort((a, b) => (a.at < b.at ? 1 : -1)),
    sheets: () => db.sheets.slice().sort((a, b) => (a.at < b.at ? 1 : -1)),
    status: () => integrationStatus(),

    async submit(draft: ChangeDraft): Promise<ChangeRequest> {
      const project = projectOrThrow(draft.projectId);
      const facts = analyzeChange(project, db.projects, db.people, draft.effects);
      const identity = nextIdentity(db);
      const createdAt = new Date().toISOString();
      const request: ChangeRequest = {
        ...identity,
        createdAt,
        status: "incoming",
        projectId: draft.projectId,
        title: draft.title,
        type: draft.type,
        requestedBy: draft.requestedBy,
        requesterRole: draft.requesterRole,
        priority: draft.priority,
        source: draft.source,
        externalRef: draft.externalRef,
        effects: draft.effects,
        ...facts,
      };
      await attachNarrative(request);
      db.requests.push(request);
      db.drafts.push(...draftPair(request, createdAt));
      db.audit.push({
        id: `audit_${request.id}_analysis`,
        requestId: request.id,
        at: createdAt,
        actor: "Scope desk",
        action: "Analysis completed",
        note: request.recommendation.summary,
        fromStatus: null,
        toStatus: "incoming",
        notionPageId: null,
        notionMocked: true,
      });
      persist(db);
      return request;
    },

    async reanalyze(id: string): Promise<ChangeRequest> {
      const request = requestOrThrow(id);
      const project = projectOrThrow(request.projectId);
      const facts = analyzeChange(project, db.projects, db.people, request.effects);
      request.impact = facts.impact;
      request.risk = facts.risk;
      request.recommendation = facts.recommendation;
      await attachNarrative(request);
      const at = new Date().toISOString();
      db.audit.push({
        id: `audit_${request.id}_rerun_${Date.now().toString(36)}`,
        requestId: request.id,
        at,
        actor: "Scope desk",
        action: "Analysis completed",
        note: request.recommendation.summary,
        fromStatus: request.status,
        toStatus: request.status,
        notionPageId: null,
        notionMocked: true,
      });
      persist(db);
      return request;
    },

    async decide(input: {
      id: string;
      decision: RecommendationKind;
      actor: string;
      note: string;
    }): Promise<{ request: ChangeRequest; notionMocked: boolean; notionError: string | null }> {
      const request = requestOrThrow(input.id);
      const project = projectOrThrow(request.projectId);
      const fromStatus = request.status;
      const toStatus = decisionStatus(input.decision);
      const at = new Date().toISOString();
      request.status = toStatus;

      let notionMocked = true;
      let notionError: string | null = null;
      let notionPageId: string | null = null;
      const title = `${request.reference} ${statusLabel[toStatus]}`;
      const body = `${project.name}. ${request.title}. ${input.actor}. ${input.note}`;
      try {
        const page = await saveNotionPage({ title, body });
        notionMocked = page.mocked;
        notionPageId = page.id;
        db.notion.push(page);
      } catch (error) {
        notionError = error instanceof Error ? error.message : "Notion did not accept the page.";
        notionMocked = true;
      }

      let sheetMocked = true;
      try {
        const sheet = await appendSheetRow([
          at,
          request.reference,
          project.name,
          statusLabel[toStatus],
          input.actor,
          input.note,
        ]);
        sheetMocked = sheet.mocked;
      } catch {
        sheetMocked = true;
      }
      db.sheets.push({
        id: `sheet_${request.id}_${Date.now().toString(36)}`,
        at,
        reference: request.reference,
        project: project.name,
        decision: statusLabel[toStatus],
        actor: input.actor,
        mocked: sheetMocked,
      });

      const entry: AuditEntry = {
        id: `audit_${request.id}_${Date.now().toString(36)}`,
        requestId: request.id,
        at,
        actor: input.actor,
        action: statusLabel[toStatus],
        note: notionError ? `${input.note} The Notion page could not be saved. The decision remains in the studio log.` : input.note,
        fromStatus,
        toStatus,
        notionPageId,
        notionMocked,
      };
      db.audit.push(entry);
      db.drafts.push(...draftPair(request, at));
      persist(db);
      return { request, notionMocked, notionError };
    },

    async releaseDraft(id: string, actor: string): Promise<DraftMessage> {
      const draft = db.drafts.find((item) => item.id === id);
      if (!draft) throw new Error("That draft is not on the desk.");
      if (draft.status === "sent") return draft;
      const result =
        draft.channel === "slack"
          ? await sendSlack({ channel: draft.destinationId, text: `${draft.subject}. ${draft.body}` })
          : await sendGmail({ to: draft.destinationId, subject: draft.subject, body: draft.body });
      const at = new Date().toISOString();
      draft.status = "sent";
      draft.sentAt = at;
      draft.mocked = result.mocked;
      db.audit.push({
        id: `audit_draft_${draft.id}`,
        requestId: draft.requestId,
        at,
        actor,
        action: result.mocked ? "Draft kept in the demo outbox" : "Message sent",
        note: `${draft.channel === "slack" ? "Slack" : "Email"} for ${draft.destinationLabel}.`,
        fromStatus: null,
        toStatus: requestOrThrow(draft.requestId).status,
        notionPageId: null,
        notionMocked: true,
      });
      persist(db);
      return draft;
    },

    reset() {
      globalStore.__scopeDesk = fresh();
      persist(globalStore.__scopeDesk);
      return globalStore.__scopeDesk;
    },
  };
}

export function listCatalog() {
  return {
    name: "Scope Change Impact Analysis",
    studio: "Harbor Pine",
    endpoints: [
      { method: "GET", path: "/api/health" },
      { method: "GET", path: "/api/projects" },
      { method: "GET", path: "/api/projects/:id" },
      { method: "GET", path: "/api/projects/:id/plan" },
      { method: "GET", path: "/api/requests" },
      { method: "POST", path: "/api/requests" },
      { method: "GET", path: "/api/requests/:id" },
      { method: "POST", path: "/api/requests/:id/analyze" },
      { method: "POST", path: "/api/requests/:id/decide" },
      { method: "GET", path: "/api/audit" },
      { method: "GET", path: "/api/drafts" },
      { method: "POST", path: "/api/drafts/:id/approve" },
      { method: "POST", path: "/api/integrations/google-forms" },
      { method: "GET", path: "/api/integrations/status" },
      { method: "POST", path: "/api/mcp" },
    ],
  };
}
