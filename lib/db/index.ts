import { Pool, neonConfig } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import { env } from "@/lib/env";
import * as schema from "./schema";

/**
 * Runtime connection: Neon's pooled endpoint (DATABASE_URL) over WebSockets,
 * which supports interactive transactions. Node 22+ ships a global WebSocket.
 * Migrations use DATABASE_URL_UNPOOLED via drizzle-kit instead (see drizzle.config.ts).
 */
if (typeof WebSocket !== "undefined") neonConfig.webSocketConstructor = WebSocket;

const globalForDb = globalThis as unknown as { __nestaraPool?: Pool };
const pool = globalForDb.__nestaraPool ?? new Pool({ connectionString: env.DATABASE_URL });
if (process.env.NODE_ENV !== "production") globalForDb.__nestaraPool = pool;

export const db = drizzle({ client: pool, schema, casing: "snake_case" });
export type DB = typeof db;
