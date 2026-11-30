import { Pool } from "pg";
import { buildDatabase } from "../lib/seed";
import { applySchema, countProjects, writeDatabase } from "../lib/storage/sql";
import { loadEnvFiles } from "./load-env";

loadEnvFiles();

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("Set DATABASE_URL to a Postgres connection string first.");
  process.exit(1);
}

const replace = process.argv.includes("--replace");
const pool = new Pool({
  connectionString: url,
  max: 1,
  ssl: url.includes("localhost") || url.includes("sslmode=disable") ? undefined : { rejectUnauthorized: !url.includes("sslmode=no-verify") },
});

const sql = {
  query: async <T extends Record<string, unknown>>(text: string, values?: unknown[]) => {
    const result = await pool.query(text, values);
    return { rows: result.rows as T[] };
  },
  exec: async (text: string) => {
    await pool.query(text);
  },
};

try {
  await applySchema(sql);
  const count = await countProjects(sql);
  if (count > 0 && !replace) {
    console.log("Projects are already stored. Nothing was overwritten. Pass --replace to restore the sample studio.");
  } else {
    await writeDatabase(sql, buildDatabase(), replace ? "replace" : "seed");
    console.log(replace ? "Sample studio restored." : "Sample studio seeded.");
  }
} finally {
  await pool.end();
}
