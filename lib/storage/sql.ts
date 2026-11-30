import fs from "fs";
import path from "path";
import type { AuditEntry, ChangeRequest, Database, DraftMessage, NotionPage, Person, Project, SecurityEvent, SheetRow } from "@/lib/types";

export type Sql = {
  query<T extends Record<string, unknown> = Record<string, unknown>>(
    text: string,
    values?: unknown[],
  ): Promise<{ rows: T[] }>;
  exec(text: string): Promise<void>;
};

const tables = [
  "people",
  "projects",
  "change_requests",
  "audit_entries",
  "drafts",
  "notion_pages",
  "sheet_rows",
  "security_events",
] as const;

export function migrationSql() {
  return fs.readFileSync(path.join(process.cwd(), "db/migrations/001_init.sql"), "utf8");
}

export async function applySchema(sql: Sql) {
  await sql.exec(migrationSql());
  await sql.query("INSERT INTO schema_migrations (id) VALUES ($1) ON CONFLICT (id) DO NOTHING", ["001_init"]);
}

function parseDocument<T>(value: unknown): T {
  if (typeof value === "string") return JSON.parse(value) as T;
  return value as T;
}

async function documents<T>(sql: Sql, table: string): Promise<T[]> {
  const result = await sql.query<{ document: T | string }>(`SELECT document FROM ${table}`);
  return result.rows.map((row) => parseDocument<T>(row.document));
}

export async function countProjects(sql: Sql) {
  const result = await sql.query<{ n: number | string }>("SELECT COUNT(*)::int AS n FROM projects");
  return Number(result.rows[0]?.n ?? 0);
}

export async function readDatabase(sql: Sql): Promise<Database> {
  const [people, projects, requests, audit, drafts, notion, sheets, security] = await Promise.all([
    documents<Person>(sql, "people"),
    documents<Project>(sql, "projects"),
    documents<ChangeRequest>(sql, "change_requests"),
    documents<AuditEntry>(sql, "audit_entries"),
    documents<DraftMessage>(sql, "drafts"),
    documents<NotionPage>(sql, "notion_pages"),
    documents<SheetRow>(sql, "sheet_rows"),
    documents<SecurityEvent>(sql, "security_events"),
  ]);
  return {
    version: 1,
    people,
    projects,
    requests,
    audit,
    drafts,
    notion,
    sheets,
    security,
  };
}

async function upsert(sql: Sql, table: string, id: string, document: unknown, requestId?: string | null) {
  const payload = JSON.stringify(document);
  if (requestId !== undefined) {
    await sql.query(
      `INSERT INTO ${table} (id, request_id, document) VALUES ($1, $2, $3::jsonb)
       ON CONFLICT (id) DO UPDATE SET request_id = EXCLUDED.request_id, document = EXCLUDED.document`,
      [id, requestId, payload],
    );
    return;
  }
  await sql.query(
    `INSERT INTO ${table} (id, document) VALUES ($1, $2::jsonb)
     ON CONFLICT (id) DO UPDATE SET document = EXCLUDED.document`,
    [id, payload],
  );
}

export async function writeDatabase(sql: Sql, db: Database, mode: "seed" | "replace") {
  if (mode === "replace") {
    for (const table of tables) {
      await sql.query(`DELETE FROM ${table}`);
    }
  }
  for (const person of db.people) await upsert(sql, "people", person.id, person);
  for (const project of db.projects) await upsert(sql, "projects", project.id, project);
  for (const request of db.requests) await upsert(sql, "change_requests", request.id, request);
  for (const entry of db.audit) await upsert(sql, "audit_entries", entry.id, entry, entry.requestId);
  for (const draft of db.drafts) await upsert(sql, "drafts", draft.id, draft, draft.requestId);
  for (const page of db.notion) await upsert(sql, "notion_pages", page.id, page);
  for (const row of db.sheets) await upsert(sql, "sheet_rows", row.id, row);
  for (const event of db.security) await upsert(sql, "security_events", event.id, event);
}

export type Repo = {
  kind: "demo" | "postgres";
  load(): Promise<Database>;
  saveRequest(request: ChangeRequest): Promise<void>;
  saveAudit(entry: AuditEntry): Promise<void>;
  saveDraft(draft: DraftMessage): Promise<void>;
  saveNotion(page: NotionPage): Promise<void>;
  saveSheet(row: SheetRow): Promise<void>;
  saveSecurity(event: SecurityEvent): Promise<void>;
  replaceAll(next: Database): Promise<void>;
};

export function createDocumentRepo(sql: Sql): Repo {
  return {
    kind: "postgres",
    load: () => readDatabase(sql),
    saveRequest: (request) => upsert(sql, "change_requests", request.id, request),
    saveAudit: (entry) => upsert(sql, "audit_entries", entry.id, entry, entry.requestId),
    saveDraft: (draft) => upsert(sql, "drafts", draft.id, draft, draft.requestId),
    saveNotion: (page) => upsert(sql, "notion_pages", page.id, page),
    saveSheet: (row) => upsert(sql, "sheet_rows", row.id, row),
    saveSecurity: (event) => upsert(sql, "security_events", event.id, event),
    replaceAll: (next) => writeDatabase(sql, next, "replace"),
  };
}
