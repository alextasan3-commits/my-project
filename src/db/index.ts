import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import { drizzle, type BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import * as schema from "./schema";

/**
 * Conexión SQLite local para la Fase 1 (desarrollo y pruebas).
 *
 * IMPORTANTE ANTES DE USAR CON TALLERES REALES:
 * SQLite local NO es adecuado para despliegues serverless o sin disco persistente.
 * Para producción con talleres reales, sustituye este adaptador por
 * `drizzle-orm/node-postgres` apuntando a un PostgreSQL gestionado
 * (manteniendo la misma lógica de negocio y el filtro `workshop_id`).
 */

export type AppDatabase = BetterSQLite3Database<typeof schema>;

const globalForDb = globalThis as unknown as {
  __kavanioSqlite?: Database.Database;
  __kavanioDb?: AppDatabase;
  __kavanioDbPath?: string;
};

export function resolveDatabasePath(customPath?: string): string {
  const configured = customPath ?? process.env.DATABASE_PATH ?? "./data/kavanio.db";
  if (configured === ":memory:") return ":memory:";
  return path.isAbsolute(configured)
    ? configured
    : path.resolve(process.cwd(), configured);
}

export function initializeSchema(sqlite: Database.Database): void {
  sqlite.pragma("foreign_keys = ON");
  if (!sqlite.memory) {
    sqlite.pragma("journal_mode = WAL");
  }
  sqlite.pragma("busy_timeout = 5000");

  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS workshops (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      slug TEXT NOT NULL,
      phone TEXT,
      address TEXT,
      opening_hours TEXT,
      is_demo INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );
    CREATE UNIQUE INDEX IF NOT EXISTS workshops_slug_idx ON workshops (slug);

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY NOT NULL,
      workshop_id TEXT NOT NULL,
      email TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'owner',
      created_at INTEGER NOT NULL,
      FOREIGN KEY (workshop_id) REFERENCES workshops(id) ON DELETE CASCADE
    );
    CREATE UNIQUE INDEX IF NOT EXISTS users_email_idx ON users (email);
    CREATE INDEX IF NOT EXISTS users_workshop_idx ON users (workshop_id);

    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL,
      token_hash TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
    CREATE UNIQUE INDEX IF NOT EXISTS sessions_token_hash_idx ON sessions (token_hash);
    CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions (user_id);

    CREATE TABLE IF NOT EXISTS customers (
      id TEXT PRIMARY KEY NOT NULL,
      workshop_id TEXT NOT NULL,
      full_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT,
      privacy_accepted_at INTEGER,
      anonymized_at INTEGER,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      FOREIGN KEY (workshop_id) REFERENCES workshops(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS customers_workshop_idx ON customers (workshop_id);
    CREATE INDEX IF NOT EXISTS customers_workshop_phone_idx ON customers (workshop_id, phone);

    CREATE TABLE IF NOT EXISTS vehicles (
      id TEXT PRIMARY KEY NOT NULL,
      workshop_id TEXT NOT NULL,
      customer_id TEXT NOT NULL,
      license_plate TEXT NOT NULL,
      make_model TEXT NOT NULL,
      year INTEGER,
      notes TEXT,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      FOREIGN KEY (workshop_id) REFERENCES workshops(id) ON DELETE CASCADE,
      FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
    );
    CREATE UNIQUE INDEX IF NOT EXISTS vehicles_workshop_plate_idx ON vehicles (workshop_id, license_plate);
    CREATE INDEX IF NOT EXISTS vehicles_customer_idx ON vehicles (customer_id);

    CREATE TABLE IF NOT EXISTS appointments (
      id TEXT PRIMARY KEY NOT NULL,
      workshop_id TEXT NOT NULL,
      customer_id TEXT NOT NULL,
      vehicle_id TEXT NOT NULL,
      scheduled_for TEXT NOT NULL,
      reason TEXT NOT NULL,
      source TEXT NOT NULL DEFAULT 'manual',
      status TEXT NOT NULL DEFAULT 'pending',
      rejection_reason TEXT,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      FOREIGN KEY (workshop_id) REFERENCES workshops(id) ON DELETE CASCADE,
      FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
      FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS appointments_workshop_status_idx ON appointments (workshop_id, status);
    CREATE INDEX IF NOT EXISTS appointments_workshop_date_idx ON appointments (workshop_id, scheduled_for);

    CREATE TABLE IF NOT EXISTS work_orders (
      id TEXT PRIMARY KEY NOT NULL,
      workshop_id TEXT NOT NULL,
      vehicle_id TEXT NOT NULL,
      appointment_id TEXT,
      status TEXT NOT NULL DEFAULT 'received',
      summary TEXT NOT NULL,
      public_note TEXT,
      is_archived INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      closed_at INTEGER,
      FOREIGN KEY (workshop_id) REFERENCES workshops(id) ON DELETE CASCADE,
      FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE,
      FOREIGN KEY (appointment_id) REFERENCES appointments(id) ON DELETE SET NULL
    );
    CREATE INDEX IF NOT EXISTS work_orders_workshop_status_idx ON work_orders (workshop_id, status);
    CREATE INDEX IF NOT EXISTS work_orders_vehicle_idx ON work_orders (vehicle_id);

    CREATE TABLE IF NOT EXISTS work_order_events (
      id TEXT PRIMARY KEY NOT NULL,
      workshop_id TEXT NOT NULL,
      work_order_id TEXT NOT NULL,
      from_status TEXT,
      to_status TEXT,
      actor_type TEXT NOT NULL,
      event_type TEXT NOT NULL,
      note TEXT,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (workshop_id) REFERENCES workshops(id) ON DELETE CASCADE,
      FOREIGN KEY (work_order_id) REFERENCES work_orders(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS work_order_events_order_idx ON work_order_events (work_order_id, created_at);
    CREATE INDEX IF NOT EXISTS work_order_events_workshop_idx ON work_order_events (workshop_id);

    CREATE TABLE IF NOT EXISTS quotes (
      id TEXT PRIMARY KEY NOT NULL,
      workshop_id TEXT NOT NULL,
      work_order_id TEXT NOT NULL,
      title TEXT NOT NULL DEFAULT 'Presupuesto de reparación',
      notes TEXT,
      status TEXT NOT NULL DEFAULT 'draft',
      total_cents INTEGER NOT NULL DEFAULT 0,
      sent_at INTEGER,
      responded_at INTEGER,
      responded_by_name TEXT,
      response_note TEXT,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      FOREIGN KEY (workshop_id) REFERENCES workshops(id) ON DELETE CASCADE,
      FOREIGN KEY (work_order_id) REFERENCES workOrders_placeholder_fix(id) ON DELETE CASCADE
    );
  `);
}
