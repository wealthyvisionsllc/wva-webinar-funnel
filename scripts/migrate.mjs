import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import pg from "pg";

const raw = process.env.POSTGRES_URL_NON_POOLING || process.env.POSTGRES_URL;
if (!raw) {
  console.error("Missing POSTGRES_URL_NON_POOLING or POSTGRES_URL");
  process.exit(1);
}

const connectionString = raw.replace(/[?&]sslmode=[^&]*/g, "").replace(/\?$/, "");
const sql = await readFile(resolve("supabase/migrations/001_init.sql"), "utf8");
const client = new pg.Client({
  connectionString,
  ssl: { rejectUnauthorized: false },
});

await client.connect();
try {
  await client.query(sql);
  console.log("Migration applied.");
} finally {
  await client.end();
}
