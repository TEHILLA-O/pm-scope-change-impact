import { Pool, type QueryResultRow } from "pg";
import { log } from "@/lib/log";
import { buildDatabase } from "@/lib/seed";
import { applySchema, countProjects, createDocumentRepo, writeDatabase, type Sql } from "@/lib/storage/sql";

function sslFor(url: string) {
  if (url.includes("sslmode=disable") || url.includes("localhost") || url.includes("127.0.0.1")) return undefined;
  if (url.includes("sslmode=no-verify")) return { rejectUnauthorized: false };
  return { rejectUnauthorized: true };
}

function poolToSql(pool: Pool): Sql {
  return {
    query: async <T extends Record<string, unknown>>(text: string, values?: unknown[]) => {
      const result = await pool.query<QueryResultRow>(text, values);
      return { rows: result.rows as T[] };
    },
    exec: async (text: string) => {
      await pool.query(text);
    },
  };
}

export async function connectPostgres(connectionString = process.env.DATABASE_URL || "") {
  const pool = new Pool({
    connectionString,
    max: 3,
    connectionTimeoutMillis: 8000,
    ssl: sslFor(connectionString),
  });
  const sql = poolToSql(pool);
  try {
    await applySchema(sql);
    if ((await countProjects(sql)) === 0) {
      await writeDatabase(sql, buildDatabase(), "seed");
      log("info", "seeded empty database");
    }
  } catch (error) {
    await pool.end().catch(() => undefined);
    throw error;
  }
  return createDocumentRepo(sql);
}
