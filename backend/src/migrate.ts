import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { Client } from "pg";
import { config } from "./config";
import { hashPassword } from "./security";
import { newPassword, normalizeUsername } from "./validation";

// Applies new SQL files in order, once each. The lock makes several copies of the server wait for one another.
export async function migrate() {
  const client = new Client({ connectionString: config.databaseUrl });
  await client.connect();
  try {
    await client.query("SELECT pg_advisory_lock(727274)");
    await client.query("CREATE TABLE IF NOT EXISTS schema_migrations (name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())");
    const folder = join(__dirname, "..", "migrations");
    const done = new Set((await client.query("SELECT name FROM schema_migrations")).rows.map((row) => row.name));
    for (const name of (await readdir(folder)).filter((file) => file.endsWith(".sql")).sort()) {
      if (done.has(name)) continue;
      await client.query("BEGIN");
      try {
        await client.query(await readFile(join(folder, name), "utf8"));
        await client.query("INSERT INTO schema_migrations (name) VALUES ($1)", [name]);
        await client.query("COMMIT");
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      }
      console.log(`Applied ${name}`);
    }
    const admins = await client.query("SELECT 1 FROM accounts WHERE role = 'admin' LIMIT 1");
    if (!admins.rowCount) {
      const username = normalizeUsername(config.admin.username);
      if (!username || !newPassword.safeParse(config.admin.password).success) throw new Error(`Set ADMIN_USERNAME and ADMIN_PASSWORD (${config.passwordLength} characters or more, not a common one) for the first start.`);
      await client.query("INSERT INTO accounts (username, display_name, role, password_hash, must_change_password) VALUES ($1,$2,'admin',$3,true)",
        [username, config.admin.displayName || username, await hashPassword(config.admin.password)]);
      console.log(`Created the first admin: ${username}`);
    }
  } finally {
    await client.end();
  }
}

if (require.main === module) migrate().catch((error) => { console.error(error); process.exit(1); });
