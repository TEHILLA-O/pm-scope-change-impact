import fs from "fs";
import path from "path";
import { buildDatabase } from "@/lib/seed";
import type { Database } from "@/lib/types";
import type { Repo } from "@/lib/storage/sql";

const STAMP = "seed1";
const FILE = path.join(process.cwd(), ".data", "store.json");

type Persisted = Database & { stamp: string };

function withSecurity(db: Database): Database {
  return { ...db, security: Array.isArray(db.security) ? db.security : [] };
}

function readFile(): Database | null {
  try {
    if (!fs.existsSync(FILE)) return null;
    const parsed = JSON.parse(fs.readFileSync(FILE, "utf8")) as Persisted;
    if (parsed?.version === 1 && parsed.stamp === STAMP && Array.isArray(parsed.requests)) {
      return withSecurity(parsed);
    }
  } catch {
    return null;
  }
  return null;
}

export function createMemoryRepo(options?: { initial?: Database; persist?: boolean }): Repo {
  const persist = options?.persist ?? process.env.SCOPE_STORE !== "memory";
  let current = withSecurity(options?.initial ?? readFile() ?? buildDatabase());

  function save() {
    if (!persist) return;
    try {
      fs.mkdirSync(path.dirname(FILE), { recursive: true });
      fs.writeFileSync(FILE, JSON.stringify({ ...current, stamp: STAMP }));
    } catch {
      // A read only filesystem keeps this process in memory.
    }
  }

  if (!options?.initial) save();

  function put<T extends { id: string }>(list: T[], item: T) {
    const index = list.findIndex((entry) => entry.id === item.id);
    if (index === -1) list.push(item);
    else list[index] = item;
    save();
  }

  return {
    kind: "demo",
    async load() {
      return current;
    },
    async saveRequest(request) {
      put(current.requests, request);
    },
    async saveAudit(entry) {
      put(current.audit, entry);
    },
    async saveDraft(draft) {
      put(current.drafts, draft);
    },
    async saveNotion(page) {
      put(current.notion, page);
    },
    async saveSheet(row) {
      put(current.sheets, row);
    },
    async saveSecurity(event) {
      put(current.security, event);
    },
    async replaceAll(next) {
      current = withSecurity(next);
      save();
    },
  };
}
