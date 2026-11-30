import { Pool } from "pg";
import { loadEnvFiles } from "./load-env";
import { applySchema } from "../lib/storage/sql";

loadEnvFiles();

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("Set DATABASE_URL to a Postgres connection string first.");
  process.exit(1);
}

const pool = new Pool({
  connectionString: url,
  max: 1,
  ssl: url.includes("localhost") || url.includes("sslmode=disable") ? undefined : { rejectUnauthorized: !url.includes("sslmode=no-verify") },
});

try {
  await applySchema({
    query: async (text, values) => {
      const result = await pool.query(text, values);
      return { rows: result.rows };
    },
    exec: async (text) => {
      await pool.query(text);
    },
  });
  console.log("Migrations applied.");
} finally {
  await pool.end();
}
