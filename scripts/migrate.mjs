import { readdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import pg from "pg";

const raw = process.env.POSTGRES_URL_NON_POOLING || process.env.POSTGRES_URL;
if (!raw) {
  console.error("Missing POSTGRES_URL_NON_POOLING or POSTGRES_URL");
  process.exit(1);
}

const connectionString = raw.replace(/[?&]sslmode=[^&]*/g, "").replace(/\?$/, "");
const dir = resolve("supabase/migrations");
const files = (await readdir(dir)).filter((name) => name.endsWith(".sql")).sort();
const client = new pg.Client({
  connectionString,
  ssl: { rejectUnauthorized: false },
});

await client.connect();
try {
  for (const file of files) {
    const sql = await readFile(resolve(dir, file), "utf8");
    await client.query(sql);
    console.log(`Applied ${file}`);
  }
} finally {
  await client.end();
}
