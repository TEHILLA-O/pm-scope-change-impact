import { PGlite } from "@electric-sql/pglite";
import { describe, expect, it } from "vitest";
import { buildDatabase } from "@/lib/seed";
import { createMemoryRepo } from "@/lib/storage/memory";
import { applySchema, createDocumentRepo, readDatabase, writeDatabase, type Sql } from "@/lib/storage/sql";

function adapter(db: PGlite): Sql {
  return {
    query: (async (text, values) => {
      const result = await db.query(text, values);
      return { rows: result.rows as Record<string, unknown>[] };
    }) as Sql["query"],
    exec: async (text) => {
      await db.exec(text);
    },
  };
}

describe("storage", () => {
  it("keeps a memory change after another load of the same store", async () => {
    const repo = createMemoryRepo({ persist: false, initial: buildDatabase() });
    const first = await repo.load();
    const request = first.requests[0]!;
    request.status = "approved";
    await repo.saveRequest(request);
    const again = await repo.load();
    expect(again.requests.find((item) => item.id === request.id)?.status).toBe("approved");
    expect(again.projects.length).toBe(8);
  });

  it("keeps a postgres row after a fresh reader is opened", async () => {
    const db = new PGlite();
    const sql = adapter(db);
    await applySchema(sql);
    await writeDatabase(sql, buildDatabase(), "seed");
    const writer = createDocumentRepo(sql);
    const seeded = await writer.load();
    const request = seeded.requests.find((item) => item.id === "cr_1842");
    expect(request?.impact.overallScore).toBe(72);
    if (!request) throw new Error("missing hero request");
    request.status = "approved_with_conditions";
    await writer.saveRequest(request);
    const reader = createDocumentRepo(sql);
    const stored = await readDatabase(sql);
    expect(stored.requests.find((item) => item.id === "cr_1842")?.status).toBe("approved_with_conditions");
    expect((await reader.load()).projects).toHaveLength(8);
    await db.close();
  });
});
