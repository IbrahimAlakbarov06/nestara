/**
 * Delete every seeded demo row (is_demo = true) and everything that belongs to it.
 * Real users (profiles with a user_id) and their own data are never deleted, except where
 * that data lives inside a demo thing (a chat with a demo student, a like on a demo post,
 * a membership in a demo group) — those rows are counted separately below.
 *
 *   npx tsx scripts/purge-demo.ts --target e2e                      dry run (default): counts only, rolls back
 *   npx tsx scripts/purge-demo.ts --target e2e --apply
 *   npx tsx scripts/purge-demo.ts --target production               dry run
 *   npx tsx scripts/purge-demo.ts --target production --apply --confirm-production
 *
 * The dry run performs the real deletes inside a transaction, counts what disappeared from
 * each table, then rolls back — so the numbers include every ON DELETE CASCADE.
 */
import { config } from "dotenv";
import { Pool, neonConfig } from "@neondatabase/serverless";

config({ path: ".env.test.local", quiet: true });
config({ path: ".env.local", quiet: true });
if (typeof WebSocket !== "undefined") neonConfig.webSocketConstructor = WebSocket;

const args = process.argv.slice(2);
const target = args[args.indexOf("--target") + 1];
const apply = args.includes("--apply");
const PRODUCTION_ENDPOINT = "ep-patient-leaf";

if (target !== "e2e" && target !== "production") {
  console.error("Usage: --target e2e|production [--apply [--confirm-production]]");
  process.exit(1);
}
const url = target === "e2e" ? process.env.TEST_DATABASE_URL : process.env.DATABASE_URL_UNPOOLED;
if (!url) {
  console.error(`${target === "e2e" ? "TEST_DATABASE_URL" : "DATABASE_URL_UNPOOLED"} is missing.`);
  process.exit(1);
}
const host = new URL(url).hostname.split(".")[0]!.replace(/-pooler$/, "");
const isProd = host.startsWith(PRODUCTION_ENDPOINT);
if ((target === "e2e") === isProd) {
  console.error(`--target ${target} but the URL points at ${host}. Refusing.`);
  process.exit(1);
}
if (apply && isProd && !args.includes("--confirm-production")) {
  console.error("Deleting on production needs --confirm-production as well.");
  process.exit(1);
}

const TABLES = [
  "student_profile",
  "connection",
  "conversation",
  "conversation_participant",
  "message",
  "study_group",
  "group_membership",
  "study_session",
  "post",
  "post_like",
  "comment",
  "user",
  "session",
  "account",
] as const;

const DEMO = `select id from student_profile where is_demo`;
const DEMO_DIRECT = `select distinct cp.conversation_id from conversation_participant cp join conversation c on c.id = cp.conversation_id
  where c.type = 'direct' and cp.profile_id in (${DEMO})`;

async function main() {
  const pool = new Pool({ connectionString: url });
  const c = await pool.connect();
  const n = async (q: string) => Number((await c.query(q)).rows[0].n);
  const counts = async () => {
    const out: Record<string, number> = {};
    for (const t of TABLES) out[t] = await n(`select count(*)::int as n from "${t}"`);
    return out;
  };
  try {
    console.log(`\n${target.toUpperCase()} · ${host} · ${apply ? "APPLY" : "dry run (rolled back)"}\n`);

    // Safety: a demo profile must never be attached to an account.
    const linked = await n(`select count(*)::int as n from student_profile where is_demo and user_id is not null`);
    if (linked > 0) throw new Error(`${linked} demo profile(s) have a user_id. Aborting; nothing was changed.`);

    const realImpact = {
      "real users' messages in chats with demo students": await n(
        `select count(*)::int as n from message m join student_profile p on p.id = m.sender_id
         where not p.is_demo and m.conversation_id in (${DEMO_DIRECT})`
      ),
      "real users' messages in demo study-group chats": await n(
        `select count(*)::int as n from message m join student_profile p on p.id = m.sender_id
         join conversation c on c.id = m.conversation_id join study_group g on g.id = c.group_id
         where not p.is_demo and g.is_demo`
      ),
      "real users' connections with demo students": await n(
        `select count(*)::int as n from connection where (requester_id in (${DEMO})) <> (addressee_id in (${DEMO}))`
      ),
      "real users' memberships in demo groups": await n(
        `select count(*)::int as n from group_membership gm join study_group g on g.id = gm.group_id
         join student_profile p on p.id = gm.profile_id where g.is_demo and not p.is_demo`
      ),
      "real users' likes on demo posts": await n(
        `select count(*)::int as n from post_like l join post po on po.id = l.post_id
         join student_profile p on p.id = l.profile_id where po.is_demo and not p.is_demo`
      ),
      "real users' comments on demo posts": await n(
        `select count(*)::int as n from comment cm join post po on po.id = cm.post_id
         join student_profile p on p.id = cm.author_id where po.is_demo and not p.is_demo`
      ),
    };
    const oddities = {
      "is_demo groups hosted by a real user": await n(
        `select count(*)::int as n from study_group g join student_profile p on p.id = g.host_id where g.is_demo and not p.is_demo`
      ),
      "is_demo posts by a real user": await n(
        `select count(*)::int as n from post po join student_profile p on p.id = po.author_id where po.is_demo and not p.is_demo`
      ),
      "profiles without an account that are NOT is_demo (kept)": await n(
        `select count(*)::int as n from student_profile where user_id is null and not is_demo`
      ),
    };

    await c.query("begin");
    const before = await counts();
    await c.query(`delete from conversation where id in (${DEMO_DIRECT})`);
    await c.query(`delete from post where is_demo`);
    await c.query(`delete from study_group where is_demo`);
    await c.query(`delete from student_profile where is_demo`);
    const after = await counts();

    // After the purge nothing demo may remain, and no real account may have been touched.
    const left = await n(`select (select count(*) from student_profile where is_demo) + (select count(*) from post where is_demo) + (select count(*) from study_group where is_demo) as n`);
    if (left !== 0) throw new Error("Demo rows remain after the deletes. Rolled back.");
    for (const t of ["user", "session", "account"] as const) {
      if (before[t] !== after[t]) throw new Error(`"${t}" changed (${before[t]} → ${after[t]}). Rolled back.`);
    }
    const realProfiles = await n(`select count(*)::int as n from student_profile where user_id is not null`);

    console.table(Object.fromEntries(TABLES.map((t) => [t, { before: before[t], deleted: before[t]! - after[t]!, after: after[t] }])));
    console.log("Real users' rows that go with demo things (included above):");
    console.table(realImpact);
    console.log("Checks:");
    console.table({ ...oddities, "real profiles after purge": realProfiles });

    if (apply) {
      await c.query("commit");
      console.log("\nCommitted.");
    } else {
      await c.query("rollback");
      console.log("\nDry run: rolled back, nothing changed.");
    }
  } catch (e) {
    await c.query("rollback").catch(() => {});
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  } finally {
    c.release();
    await pool.end();
  }
}

main();
