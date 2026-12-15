/**
 * Grant or revoke the admin role for an EXISTING account. Never creates accounts or passwords:
 * the person registers on the site first and sets their own password.
 *
 *   npm run admin:grant -- someone@example.com
 *   npm run admin:revoke -- someone@example.com
 *
 * Uses DATABASE_URL_UNPOOLED / DATABASE_URL from the environment, else .env.local (the shared database).
 * After a grant, the admin is asked to set up two-factor auth before any admin page opens.
 */
import { config } from "dotenv";
import { Pool } from "@neondatabase/serverless";

config({ path: ".env.local", quiet: true }); // never overrides variables that are already set

const [command, rawEmail] = process.argv.slice(2);
const email = rawEmail?.trim().toLowerCase();
if ((command !== "grant" && command !== "revoke") || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error("Usage: npm run admin:grant -- <email>   |   npm run admin:revoke -- <email>");
  process.exit(2);
}

const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is missing (run `vercel env pull .env.local`).");
  process.exit(2);
}
// Only the Neon endpoint id is printed, never the URL or credentials.
const endpoint = new URL(url).hostname.split(".")[0]!.replace(/-pooler$/, "");

async function main() {
  const pool = new Pool({ connectionString: url });
  try {
    const { rows } = await pool.query<{ id: string; role: string | null; banned: boolean | null }>(
      `select id, role, banned from "user" where lower(email) = $1 limit 1`,
      [email]
    );
    const user = rows[0];
    if (!user) {
      console.error(`[${endpoint}] No account with that email. They must register on the site first.`);
      process.exitCode = 1;
      return;
    }

    if (command === "grant") {
      if (user.role === "admin") return console.log(`[${endpoint}] Already an admin.`);
      await pool.query(`update "user" set role = 'admin' where id = $1`, [user.id]);
    } else {
      if (user.role !== "admin") return console.log(`[${endpoint}] Not an admin.`);
      const { rows: others } = await pool.query<{ n: number }>(
        `select count(*)::int as n from "user" where role = 'admin' and coalesce(banned, false) = false and id <> $1`,
        [user.id]
      );
      if ((others[0]?.n ?? 0) === 0) {
        console.error(`[${endpoint}] That is the last admin. Grant someone else first.`);
        process.exitCode = 1;
        return;
      }
      await pool.query(`update "user" set role = 'user' where id = $1`, [user.id]);
    }
    // Same audit log as the dashboard; no admin id (it came from the command line).
    await pool.query(
      `insert into admin_audit_log (admin_id, action, target_type, target_id, details) values (null, $1, 'user', $2, $3)`,
      [command === "grant" ? "role.granted" : "role.revoked", user.id, JSON.stringify({ via: "cli" })]
    );
    console.log(`[${endpoint}] ${command === "grant" ? "Granted" : "Revoked"} admin role.`);
  } finally {
    await pool.end();
  }
}

main().catch((e) => {
  console.error("Failed:", e instanceof Error ? e.message : "unknown error");
  process.exit(1);
});
