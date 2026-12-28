import { Pool, type PoolConfig } from "pg";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { SCHEMA_DDL_STATEMENTS } from "./schema-sql";
import * as schema from "./schema";

/**
 * Adaptador PostgreSQL de Kavanio (Render / producción).
 *
 * - Usa `DATABASE_URL` con `pg.Pool` + `drizzle-orm/node-postgres`.
 * - Detecta automáticamente si SSL es necesario (red interna de Render vs.
 *   conexión externa / `sslmode=require` / `DATABASE_SSL`).
 * - Inicializa de forma idempotente las 11 tablas aprobadas la primera vez
 *   que la app se conecta (y también mediante `npm run db:migrate`).
 */

export type AppDatabase = PgDatabase<PgQueryResultHKT, typeof schema>;
export type AppTransaction = Parameters<
  Parameters<AppDatabase["transaction"]>[0]
>[0];

const globalForDb = globalThis as unknown as {
  __kavanioPgPool?: Pool;
  __kavanioPgDb?: NodePgDatabase<typeof schema>;
  __kavanioPgUrl?: string;
  __kavanioSchemaReady?: Promise<void>;
};

export function resolveDatabaseUrl(customUrl?: string): string {
  const url = (customUrl ?? process.env.DATABASE_URL ?? "").trim();
  if (!url) {
    throw new Error(
      "Falta la variable de entorno DATABASE_URL. Configura PostgreSQL en Render o en tu archivo .env local."
    );
  }
  return url;
}

export function resolveSslOption(connectionString: string): PoolConfig["ssl"] {
  const envFlag = process.env.DATABASE_SSL?.trim().toLowerCase();
  if (envFlag === "true" || envFlag === "1") {
    return { rejectUnauthorized: false };
  }
  if (envFlag === "false" || envFlag === "0") {
    return false;
  }

  try {
    const parsed = new URL(connectionString);
    const sslmode = parsed.searchParams.get("sslmode")?.toLowerCase();
    if (sslmode === "disable") return false;
    if (sslmode === "require" || sslmode === "no-verify" || sslmode === "prefer") {
      return { rejectUnauthorized: false };
    }

    const host = parsed.hostname.toLowerCase();
    // Red local o red privada interna de Render (host tipo `dpg-xxxx-a`, sin punto).
    if (
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "::1" ||
      !host.includes(".")
    ) {
      return false;
    }

    // URL externa de Render u otro PostgreSQL gestionado en la nube.
    return { rejectUnauthorized: false };
  } catch {
    return false;
  }
}

export function createPool(customUrl?: string): { pool: Pool; url: string } {
  const url = resolveDatabaseUrl(customUrl);
  const ssl = resolveSslOption(url);
  const pool = new Pool({
    connectionString: url,
    ssl,
    max: Number(process.env.DATABASE_POOL_MAX ?? 10) || 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 15_000,
  });
  return { pool, url };
}

export async function initializeSchema(
  executor: { query: (sql: string) => Promise<unknown> }
): Promise<void> {
  for (const statement of SCHEMA_DDL_STATEMENTS) {
    await executor.query(statement);
  }
}

function getPoolAndDb(customUrl?: string): {
  pool: Pool;
  db: NodePgDatabase<typeof schema>;
  url: string;
} {
  const targetUrl = resolveDatabaseUrl(customUrl);
  if (
    globalForDb.__kavanioPgPool &&
    globalForDb.__kavanioPgDb &&
    globalForDb.__kavanioPgUrl === targetUrl
  ) {
    return {
      pool: globalForDb.__kavanioPgPool,
      db: globalForDb.__kavanioPgDb,
      url: targetUrl,
    };
  }

  if (globalForDb.__kavanioPgPool) {
    globalForDb.__kavanioPgPool.end().catch(() => {});
    globalForDb.__kavanioSchemaReady = undefined;
  }

  const { pool, url } = createPool(targetUrl);
  const db = drizzle(pool, { schema });
  globalForDb.__kavanioPgPool = pool;
  globalForDb.__kavanioPgDb = db;
  globalForDb.__kavanioPgUrl = url;
  return { pool, db, url };
}

export async function getDb(): Promise<AppDatabase> {
  const { pool, db } = getPoolAndDb();
  if (!globalForDb.__kavanioSchemaReady) {
    globalForDb.__kavanioSchemaReady = initializeSchema(pool).catch((err) => {
      // Permitir reintentar en la siguiente petición si la BD aún está arrancando.
      globalForDb.__kavanioSchemaReady = undefined;
      throw err;
    });
  }
  await globalForDb.__kavanioSchemaReady;
  return db;
}

export async function pingDatabase(): Promise<void> {
  const { pool } = getPoolAndDb();
  if (!globalForDb.__kavanioSchemaReady) {
    globalForDb.__kavanioSchemaReady = initializeSchema(pool).catch((err) => {
      globalForDb.__kavanioSchemaReady = undefined;
      throw err;
    });
  }
  await globalForDb.__kavanioSchemaReady;
  await pool.query("SELECT 1");
}

export async function closeDatabase(): Promise<void> {
  if (globalForDb.__kavanioPgPool) {
    try {
      await globalForDb.__kavanioPgPool.end();
    } catch {
      // ignore close errors
    }
    globalForDb.__kavanioPgPool = undefined;
    globalForDb.__kavanioPgDb = undefined;
    globalForDb.__kavanioPgUrl = undefined;
    globalForDb.__kavanioSchemaReady = undefined;
  }
}

export { schema };
