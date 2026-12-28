import {
  pgTable,
  text,
  integer,
  bigint,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";

/**
 * Modelo mínimo de datos de la Fase 1 de Kavanio (11 tablas exactas) en PostgreSQL.
 * Todas las tablas de negocio llevan `workshopId` para garantizar el
 * aislamiento estricto entre talleres y permitir activar Row-Level Security
 * sobre `workshop_id` más adelante si se desea.
 *
 * Las marcas temporales se almacenan en milisegundos (BIGINT) con mode: "number".
 */

// 1. Taller (raíz de aislamiento multi-taller)
export const workshops = pgTable(
  "workshops",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    phone: text("phone"),
    address: text("address"),
    openingHours: text("opening_hours"),
    isDemo: integer("is_demo").notNull().default(0),
    createdAt: bigint("created_at", { mode: "number" }).notNull(),
    updatedAt: bigint("updated_at", { mode: "number" }).notNull(),
  },
  (table) => [uniqueIndex("workshops_slug_idx").on(table.slug)]
);

// 2. Usuarios de acceso del taller
export const users = pgTable(
  "users",
  {
    id: text("id").primaryKey(),
    workshopId: text("workshop_id")
      .notNull()
      .references(() => workshops.id, { onDelete: "cascade" }),
    email: text("email").notNull(),
    passwordHash: text("password_hash").notNull(),
    fullName: text("full_name").notNull(),
    role: text("role").notNull().default("owner"), // owner | staff
    createdAt: bigint("created_at", { mode: "number" }).notNull(),
  },
  (table) => [
    uniqueIndex("users_email_idx").on(table.email),
    index("users_workshop_idx").on(table.workshopId),
  ]
);

// 3. Sesiones activas en servidor (solo se almacena hash SHA-256 del token)
export const sessions = pgTable(
  "sessions",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    expiresAt: bigint("expires_at", { mode: "number" }).notNull(),
    createdAt: bigint("created_at", { mode: "number" }).notNull(),
  },
  (table) => [
    uniqueIndex("sessions_token_hash_idx").on(table.tokenHash),
    index("sessions_user_idx").on(table.userId),
  ]
);

// 4. Clientes del taller (minimización RGPD + anonimización/supresión)
export const customers = pgTable(
  "customers",
  {
    id: text("id").primaryKey(),
    workshopId: text("workshop_id")
      .notNull()
      .references(() => workshops.id, { onDelete: "cascade" }),
    fullName: text("full_name").notNull(),
    phone: text("phone").notNull(),
    email: text("email"),
    privacyAcceptedAt: bigint("privacy_accepted_at", { mode: "number" }),
    anonymizedAt: bigint("anonymized_at", { mode: "number" }),
    createdAt: bigint("created_at", { mode: "number" }).notNull(),
    updatedAt: bigint("updated_at", { mode: "number" }).notNull(),
  },
  (table) => [
    index("customers_workshop_idx").on(table.workshopId),
    index("customers_workshop_phone_idx").on(table.workshopId, table.phone),
  ]
);

// 5. Vehículos asociados al cliente y taller
export const vehicles = pgTable(
  "vehicles",
  {
    id: text("id").primaryKey(),
    workshopId: text("workshop_id")
      .notNull()
      .references(() => workshops.id, { onDelete: "cascade" }),
    customerId: text("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    licensePlate: text("license_plate").notNull(),
    makeModel: text("make_model").notNull(),
    year: integer("year"),
    notes: text("notes"),
    createdAt: bigint("created_at", { mode: "number" }).notNull(),
    updatedAt: bigint("updated_at", { mode: "number" }).notNull(),
  },
  (table) => [
    uniqueIndex("vehicles_workshop_plate_idx").on(
      table.workshopId,
      table.licensePlate
    ),
    index("vehicles_customer_idx").on(table.customerId),
  ]
);

// 6. Citas y solicitudes públicas
export const appointments = pgTable(
  "appointments",
  {
    id: text("id").primaryKey(),
    workshopId: text("workshop_id")
      .notNull()
      .references(() => workshops.id, { onDelete: "cascade" }),
    customerId: text("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade" }),
    vehicleId: text("vehicle_id")
      .notNull()
      .references(() => vehicles.id, { onDelete: "cascade" }),
    scheduledFor: text("scheduled_for").notNull(), // YYYY-MM-DDTHH:mm
    reason: text("reason").notNull(),
    source: text("source").notNull().default("manual"), // manual | public_request
    status: text("status").notNull().default("pending"), // pending | accepted | rejected | cancelled | completed
    rejectionReason: text("rejection_reason"),
    createdAt: bigint("created_at", { mode: "number" }).notNull(),
    updatedAt: bigint("updated_at", { mode: "number" }).notNull(),
  },
  (table) => [
    index("appointments_workshop_status_idx").on(table.workshopId, table.status),
    index("appointments_workshop_date_idx").on(
      table.workshopId,
      table.scheduledFor
    ),
  ]
);

// 7. Órdenes de trabajo / coches en el taller
export const workOrders = pgTable(
  "work_orders",
  {
    id: text("id").primaryKey(),
    workshopId: text("workshop_id")
      .notNull()
      .references(() => workshops.id, { onDelete: "cascade" }),
    vehicleId: text("vehicle_id")
      .notNull()
      .references(() => vehicles.id, { onDelete: "cascade" }),
    appointmentId: text("appointment_id").references(() => appointments.id, {
      onDelete: "set null",
    }),
    status: text("status").notNull().default("received"),
    summary: text("summary").notNull(),
    publicNote: text("public_note"),
    isArchived: integer("is_archived").notNull().default(0),
    createdAt: bigint("created_at", { mode: "number" }).notNull(),
    updatedAt: bigint("updated_at", { mode: "number" }).notNull(),
    closedAt: bigint("closed_at", { mode: "number" }),
  },
  (table) => [
    index("work_orders_workshop_status_idx").on(table.workshopId, table.status),
    index("work_orders_vehicle_idx").on(table.vehicleId),
  ]
);

// 8. Historial paso a paso de la orden (trazabilidad para cliente y taller)
export const workOrderEvents = pgTable(
  "work_order_events",
  {
    id: text("id").primaryKey(),
    workshopId: text("workshop_id")
      .notNull()
      .references(() => workshops.id, { onDelete: "cascade" }),
    workOrderId: text("work_order_id")
      .notNull()
      .references(() => workOrders.id, { onDelete: "cascade" }),
    fromStatus: text("from_status"),
    toStatus: text("to_status"),
    actorType: text("actor_type").notNull(), // workshop | customer
    eventType: text("event_type").notNull(), // status_change | note | quote_sent | quote_approved | quote_rejected | link_created | link_revoked | rgpd_erasure
    note: text("note"),
    createdAt: bigint("created_at", { mode: "number" }).notNull(),
  },
  (table) => [
    index("work_order_events_order_idx").on(table.workOrderId, table.createdAt),
    index("work_order_events_workshop_idx").on(table.workshopId),
  ]
);

// 9. Presupuesto asociado a la orden de trabajo
export const quotes = pgTable(
  "quotes",
  {
    id: text("id").primaryKey(),
    workshopId: text("workshop_id")
      .notNull()
      .references(() => workshops.id, { onDelete: "cascade" }),
    workOrderId: text("work_order_id")
      .notNull()
      .references(() => workOrders.id, { onDelete: "cascade" }),
    title: text("title").notNull().default("Presupuesto de reparación"),
    notes: text("notes"),
    status: text("status").notNull().default("draft"), // draft | sent | approved | rejected
    totalCents: integer("total_cents").notNull().default(0),
    sentAt: bigint("sent_at", { mode: "number" }),
    respondedAt: bigint("responded_at", { mode: "number" }),
    respondedByName: text("responded_by_name"),
    responseNote: text("response_note"),
    createdAt: bigint("created_at", { mode: "number" }).notNull(),
    updatedAt: bigint("updated_at", { mode: "number" }).notNull(),
  },
  (table) => [
    index("quotes_workshop_idx").on(table.workshopId),
    index("quotes_work_order_idx").on(table.workOrderId),
  ]
);

// 10. Partidas del presupuesto (total siempre calculado en el servidor)
export const quoteItems = pgTable(
  "quote_items",
  {
    id: text("id").primaryKey(),
    workshopId: text("workshop_id")
      .notNull()
      .references(() => workshops.id, { onDelete: "cascade" }),
    quoteId: text("quote_id")
      .notNull()
      .references(() => quotes.id, { onDelete: "cascade" }),
    description: text("description").notNull(),
    quantity: integer("quantity").notNull().default(1),
    unitPriceCents: integer("unit_price_cents").notNull().default(0),
    lineTotalCents: integer("line_total_cents").notNull().default(0),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (table) => [
    index("quote_items_quote_idx").on(table.quoteId),
    index("quote_items_workshop_idx").on(table.workshopId),
  ]
);

// 11. Enlaces seguros del cliente (token guardado solo como hash SHA-256)
export const trackingLinks = pgTable(
  "tracking_links",
  {
    id: text("id").primaryKey(),
    workshopId: text("workshop_id")
      .notNull()
      .references(() => workshops.id, { onDelete: "cascade" }),
    workOrderId: text("work_order_id")
      .notNull()
      .references(() => workOrders.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    expiresAt: bigint("expires_at", { mode: "number" }).notNull(),
    revokedAt: bigint("revoked_at", { mode: "number" }),
    lastAccessedAt: bigint("last_accessed_at", { mode: "number" }),
    createdAt: bigint("created_at", { mode: "number" }).notNull(),
  },
  (table) => [
    uniqueIndex("tracking_links_token_hash_idx").on(table.tokenHash),
    index("tracking_links_order_idx").on(table.workOrderId),
    index("tracking_links_workshop_idx").on(table.workshopId),
  ]
);
