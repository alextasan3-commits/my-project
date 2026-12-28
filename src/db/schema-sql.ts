/**
 * DDL idempotente de las 11 tablas aprobadas de Kavanio para PostgreSQL.
 * Se ejecuta automáticamente al iniciar la conexión (de forma segura una sola
 * vez por proceso) y también mediante `npm run db:migrate`.
 */
export const SCHEMA_DDL_STATEMENTS: readonly string[] = [
  `CREATE TABLE IF NOT EXISTS workshops (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    slug TEXT NOT NULL,
    phone TEXT,
    address TEXT,
    opening_hours TEXT,
    is_demo INTEGER NOT NULL DEFAULT 0,
    created_at BIGINT NOT NULL,
    updated_at BIGINT NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS workshops_slug_idx ON workshops (slug)`,

  `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY NOT NULL,
    workshop_id TEXT NOT NULL REFERENCES workshops(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    full_name TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'owner',
    created_at BIGINT NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS users_email_idx ON users (email)`,
  `CREATE INDEX IF NOT EXISTS users_workshop_idx ON users (workshop_id)`,

  `CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL,
    expires_at BIGINT NOT NULL,
    created_at BIGINT NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS sessions_token_hash_idx ON sessions (token_hash)`,
  `CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions (user_id)`,

  `CREATE TABLE IF NOT EXISTS customers (
    id TEXT PRIMARY KEY NOT NULL,
    workshop_id TEXT NOT NULL REFERENCES workshops(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT,
    privacy_accepted_at BIGINT,
    anonymized_at BIGINT,
    created_at BIGINT NOT NULL,
    updated_at BIGINT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS customers_workshop_idx ON customers (workshop_id)`,
  `CREATE INDEX IF NOT EXISTS customers_workshop_phone_idx ON customers (workshop_id, phone)`,

  `CREATE TABLE IF NOT EXISTS vehicles (
    id TEXT PRIMARY KEY NOT NULL,
    workshop_id TEXT NOT NULL REFERENCES workshops(id) ON DELETE CASCADE,
    customer_id TEXT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    license_plate TEXT NOT NULL,
    make_model TEXT NOT NULL,
    year INTEGER,
    notes TEXT,
    created_at BIGINT NOT NULL,
    updated_at BIGINT NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS vehicles_workshop_plate_idx ON vehicles (workshop_id, license_plate)`,
  `CREATE INDEX IF NOT EXISTS vehicles_customer_idx ON vehicles (customer_id)`,

  `CREATE TABLE IF NOT EXISTS appointments (
    id TEXT PRIMARY KEY NOT NULL,
    workshop_id TEXT NOT NULL REFERENCES workshops(id) ON DELETE CASCADE,
    customer_id TEXT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    vehicle_id TEXT NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
    scheduled_for TEXT NOT NULL,
    reason TEXT NOT NULL,
    source TEXT NOT NULL DEFAULT 'manual',
    status TEXT NOT NULL DEFAULT 'pending',
    rejection_reason TEXT,
    created_at BIGINT NOT NULL,
    updated_at BIGINT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS appointments_workshop_status_idx ON appointments (workshop_id, status)`,
  `CREATE INDEX IF NOT EXISTS appointments_workshop_date_idx ON appointments (workshop_id, scheduled_for)`,

  `CREATE TABLE IF NOT EXISTS work_orders (
    id TEXT PRIMARY KEY NOT NULL,
    workshop_id TEXT NOT NULL REFERENCES workshops(id) ON DELETE CASCADE,
    vehicle_id TEXT NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
    appointment_id TEXT REFERENCES appointments(id) ON DELETE SET NULL,
    status TEXT NOT NULL DEFAULT 'received',
    summary TEXT NOT NULL,
    public_note TEXT,
    is_archived INTEGER NOT NULL DEFAULT 0,
    created_at BIGINT NOT NULL,
    updated_at BIGINT NOT NULL,
    closed_at BIGINT
  )`,
  `CREATE INDEX IF NOT EXISTS work_orders_workshop_status_idx ON work_orders (workshop_id, status)`,
  `CREATE INDEX IF NOT EXISTS work_orders_vehicle_idx ON work_orders (vehicle_id)`,

  `CREATE TABLE IF NOT EXISTS work_order_events (
    id TEXT PRIMARY KEY NOT NULL,
    workshop_id TEXT NOT NULL REFERENCES workshops(id) ON DELETE CASCADE,
    work_order_id TEXT NOT NULL REFERENCES work_orders(id) ON DELETE CASCADE,
    from_status TEXT,
    to_status TEXT,
    actor_type TEXT NOT NULL,
    event_type TEXT NOT NULL,
    note TEXT,
    created_at BIGINT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS work_order_events_order_idx ON work_order_events (work_order_id, created_at)`,
  `CREATE INDEX IF NOT EXISTS work_order_events_workshop_idx ON work_order_events (workshop_id)`,

  `CREATE TABLE IF NOT EXISTS quotes (
    id TEXT PRIMARY KEY NOT NULL,
    workshop_id TEXT NOT NULL REFERENCES workshops(id) ON DELETE CASCADE,
    work_order_id TEXT NOT NULL REFERENCES work_orders(id) ON DELETE CASCADE,
    title TEXT NOT NULL DEFAULT 'Presupuesto de reparación',
    notes TEXT,
    status TEXT NOT NULL DEFAULT 'draft',
    total_cents INTEGER NOT NULL DEFAULT 0,
    sent_at BIGINT,
    responded_at BIGINT,
    responded_by_name TEXT,
    response_note TEXT,
    created_at BIGINT NOT NULL,
    updated_at BIGINT NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS quotes_workshop_idx ON quotes (workshop_id)`,
  `CREATE INDEX IF NOT EXISTS quotes_work_order_idx ON quotes (work_order_id)`,

  `CREATE TABLE IF NOT EXISTS quote_items (
    id TEXT PRIMARY KEY NOT NULL,
    workshop_id TEXT NOT NULL REFERENCES workshops(id) ON DELETE CASCADE,
    quote_id TEXT NOT NULL REFERENCES quotes(id) ON DELETE CASCADE,
    description TEXT NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 1,
    unit_price_cents INTEGER NOT NULL DEFAULT 0,
    line_total_cents INTEGER NOT NULL DEFAULT 0,
    sort_order INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE INDEX IF NOT EXISTS quote_items_quote_idx ON quote_items (quote_id)`,
  `CREATE INDEX IF NOT EXISTS quote_items_workshop_idx ON quote_items (workshop_id)`,

  `CREATE TABLE IF NOT EXISTS tracking_links (
    id TEXT PRIMARY KEY NOT NULL,
    workshop_id TEXT NOT NULL REFERENCES workshops(id) ON DELETE CASCADE,
    work_order_id TEXT NOT NULL REFERENCES work_orders(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL,
    expires_at BIGINT NOT NULL,
    revoked_at BIGINT,
    last_accessed_at BIGINT,
    created_at BIGINT NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS tracking_links_token_hash_idx ON tracking_links (token_hash)`,
  `CREATE INDEX IF NOT EXISTS tracking_links_order_idx ON tracking_links (work_order_id)`,
  `CREATE INDEX IF NOT EXISTS tracking_links_workshop_idx ON tracking_links (workshop_id)`,
];
