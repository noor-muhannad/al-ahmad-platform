// Makes test pilgrims and guides with ready sessions for the load test. Never run it on the real season's database.
// Usage: LOAD_TEST=yes DATABASE_URL=... node load/seed.mjs 5000      (remove them: node load/seed.mjs clean)
import { createHash, randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";
import { createRequire } from "node:module";

const pg = createRequire(new URL("../backend/package.json", import.meta.url))("pg");
if (process.env.LOAD_TEST !== "yes") throw new Error("Set LOAD_TEST=yes to confirm this is a test database.");
const db = new pg.Client(process.env.DATABASE_URL);
await db.connect();
await db.query("DELETE FROM accounts WHERE campaign_id LIKE 'LOAD-%'");
await db.query("DELETE FROM campaigns WHERE id LIKE 'LOAD-%'");
if (process.argv[2] !== "clean") {
  const count = Number(process.argv[2] || 5000);
  const campaigns = Math.ceil(count / 100);
  await db.query("INSERT INTO campaigns (id, name, code) SELECT 'LOAD-' || g, 'اختبار ' || g, 'LOAD-' || g FROM generate_series(1, $1::int) g", [campaigns]);
  await db.query("INSERT INTO accounts (username, display_name, role, campaign_id) SELECT 'load-p' || g, 'حاج ' || g, 'pilgrim', 'LOAD-' || (g % $2::int + 1) FROM generate_series(1, $1::int) g", [count, campaigns]);
  await db.query("INSERT INTO accounts (username, display_name, role, campaign_id) SELECT 'load-g' || g, 'مرشد ' || g, 'maleGuide', 'LOAD-' || g FROM generate_series(1, $1::int) g", [campaigns]);
  const { rows } = await db.query("SELECT id, role FROM accounts WHERE campaign_id LIKE 'LOAD-%'");
  const people = rows.map((row) => ({ ...row, token: randomBytes(32).toString("base64url") }));
  await db.query("INSERT INTO sessions (token_hash, account_id, expires_at) SELECT t, a, now() + interval '1 day' FROM unnest($1::text[], $2::uuid[]) u(t, a)",
    [people.map((person) => createHash("sha256").update(person.token).digest("base64url")), people.map((person) => person.id)]);
  const tokens = (role) => people.filter((person) => person.role === role).map((person) => person.token);
  writeFileSync(new URL("tokens.json", import.meta.url), JSON.stringify({ pilgrims: tokens("pilgrim"), guides: tokens("maleGuide") }));
  console.log(`${count} pilgrims and ${campaigns} guides are ready.`);
}
await db.end();
