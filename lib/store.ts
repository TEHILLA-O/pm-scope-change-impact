import "server-only";

import { appendSheetRow } from "@/lib/adapters/sheets";
import { sendGmail } from "@/lib/adapters/gmail";
import { saveNotionPage } from "@/lib/adapters/notion";
import { sendSlack } from "@/lib/adapters/slack";
import { narrate } from "@/lib/ai/narrate";
import { analyzeChange } from "@/lib/analyze";
import { integrationStatus } from "@/lib/env";
import { PublicError } from "@/lib/errors";
import { decisionStatus, statusLabel } from "@/lib/labels";
import { log } from "@/lib/log";
import { buildDatabase } from "@/lib/seed";
import { getRepo } from "@/lib/storage";
import type { Repo } from "@/lib/storage/sql";
import type {
  AuditEntry,
  ChangeDraft,
  ChangeRequest,
  Database,
  DraftMessage,
  RecommendationKind,
  SecurityEvent,
} from "@/lib/types";

function projectOrThrow(db: Database, projectId: string) {
  const project = db.projects.find((item) => item.id === projectId);
  if (!project) throw new PublicError("That project is not on the desk.", 404);
  return project;
}

function requestOrThrow(db: Database, id: string) {
  const request = db.requests.find((item) => item.id === id || item.reference === id);
  if (!request) throw new PublicError("That change request is not on the desk.", 404);
  return request;
}

function nextIdentity(db: Database) {
  const numbers = db.requests
    .map((request) => Number(request.reference.replace(/\D/g, "")))
    .filter((value) => Number.isFinite(value));
  const next = Math.max(1800, ...numbers) + 1;
  return { id: `cr_${next}`, reference: `CR ${next}` };
}

function draftPair(db: Database, request: ChangeRequest, at: string): DraftMessage[] {
  const project = projectOrThrow(db, request.projectId);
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

async function attachNarrative(db: Database, request: ChangeRequest) {
  const project = projectOrThrow(db, request.projectId);
  request.recommendation = await narrate(
    {
      impact: request.impact,
      risk: request.risk,
      recommendation: request.recommendation,
    },
    { title: request.title, project: project.name },
  );
}

function createDesk(repo: Repo, db: Database) {
  return {
    mode: repo.kind,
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
    drafts: (requestId?: string) => db.drafts.filter((draft) => (requestId ? draft.requestId === requestId : true)),
    notion: () => db.notion.slice().sort((a, b) => (a.at < b.at ? 1 : -1)),
    sheets: () => db.sheets.slice().sort((a, b) => (a.at < b.at ? 1 : -1)),
    security: () => db.security.slice().sort((a, b) => (a.at < b.at ? 1 : -1)),
    status: () => integrationStatus(),

    async recordSecurity(action: string, actor: string, note: string) {
      const event: SecurityEvent = {
        id: `sec_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        at: new Date().toISOString(),
        actor,
        action,
        note,
      };
      await repo.saveSecurity(event);
      if (!db.security.some((item) => item.id === event.id)) db.security.push(event);
      return event;
    },

    async submit(draft: ChangeDraft): Promise<ChangeRequest> {
      const project = projectOrThrow(db, draft.projectId);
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
      await attachNarrative(db, request);
      await repo.saveRequest(request);
      if (!db.requests.some((item) => item.id === request.id)) db.requests.push(request);
      const drafts = draftPair(db, request, createdAt);
      for (const item of drafts) await repo.saveDraft(item);
      const entry: AuditEntry = {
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
      };
      await repo.saveAudit(entry);
      log("info", "change submitted", { requestId: request.id, projectId: request.projectId });
      return request;
    },

    async reanalyze(id: string): Promise<ChangeRequest> {
      const request = requestOrThrow(db, id);
      const project = projectOrThrow(db, request.projectId);
      const facts = analyzeChange(project, db.projects, db.people, request.effects);
      request.impact = facts.impact;
      request.risk = facts.risk;
      request.recommendation = facts.recommendation;
      await attachNarrative(db, request);
      await repo.saveRequest(request);
      const at = new Date().toISOString();
      const entry: AuditEntry = {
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
      };
      await repo.saveAudit(entry);
      return request;
    },

    async decide(input: {
      id: string;
      decision: RecommendationKind;
      actor: string;
      note: string;
    }): Promise<{ request: ChangeRequest; notionMocked: boolean; notionError: string | null }> {
      const request = requestOrThrow(db, input.id);
      const project = projectOrThrow(db, request.projectId);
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
        await repo.saveNotion(page);
      } catch (error) {
        log("warn", "notion write failed", { message: error instanceof Error ? error.message : "failed" });
        notionError = "Notion did not accept the page.";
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
      } catch (error) {
        log("warn", "sheets write failed", { message: error instanceof Error ? error.message : "failed" });
        sheetMocked = true;
      }
      await repo.saveSheet({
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
        note: notionError
          ? `${input.note} The Notion page could not be saved. The decision remains in the studio log.`
          : input.note,
        fromStatus,
        toStatus,
        notionPageId,
        notionMocked,
      };
      await repo.saveAudit(entry);
      await repo.saveRequest(request);
      for (const item of draftPair(db, request, at)) await repo.saveDraft(item);
      log("info", "decision recorded", { requestId: request.id, status: toStatus, actor: input.actor });
      return { request, notionMocked, notionError };
    },

    async releaseDraft(id: string, actor: string): Promise<DraftMessage> {
      const draft = db.drafts.find((item) => item.id === id);
      if (!draft) throw new PublicError("That draft is not on the desk.", 404);
      if (draft.status === "sent") return draft;
      const result =
        draft.channel === "slack"
          ? await sendSlack({ channel: draft.destinationId, text: `${draft.subject}. ${draft.body}` })
          : await sendGmail({ to: draft.destinationId, subject: draft.subject, body: draft.body });
      const at = new Date().toISOString();
      draft.status = "sent";
      draft.sentAt = at;
      draft.mocked = result.mocked;
      await repo.saveDraft(draft);
      const request = requestOrThrow(db, draft.requestId);
      await repo.saveAudit({
        id: `audit_draft_${draft.id}`,
        requestId: draft.requestId,
        at,
        actor,
        action: result.mocked ? "Draft kept in the demo outbox" : "Message sent",
        note: `${draft.channel === "slack" ? "Slack" : "Email"} for ${draft.destinationLabel}.`,
        fromStatus: null,
        toStatus: request.status,
        notionPageId: null,
        notionMocked: true,
      });
      log("info", "draft released", { draftId: draft.id, mocked: result.mocked, actor });
      return draft;
    },

    async reset() {
      const next = buildDatabase();
      await repo.replaceAll(next);
      log("info", "sample desk restored");
      return next;
    },
  };
}

export async function getDesk() {
  const repo = await getRepo();
  const db = await repo.load();
  return createDesk(repo, db);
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
      { method: "POST", path: "/api/requests/preview" },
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
