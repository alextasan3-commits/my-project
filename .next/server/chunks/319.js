"use strict";exports.id=319,exports.ids=[319],exports.modules={70241:(a,b,c)=>{c.d(b,{g:()=>d});let d=[`CREATE TABLE IF NOT EXISTS workshops (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    slug TEXT NOT NULL,
    phone TEXT,
    address TEXT,
    opening_hours TEXT,
    is_demo INTEGER NOT NULL DEFAULT 0,
    created_at BIGINT NOT NULL,
    updated_at BIGINT NOT NULL
  )`,"CREATE UNIQUE INDEX IF NOT EXISTS workshops_slug_idx ON workshops (slug)",`CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY NOT NULL,
    workshop_id TEXT NOT NULL REFERENCES workshops(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    full_name TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'owner',
    created_at BIGINT NOT NULL
  )`,"CREATE UNIQUE INDEX IF NOT EXISTS users_email_idx ON users (email)","CREATE INDEX IF NOT EXISTS users_workshop_idx ON users (workshop_id)",`CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY NOT NULL,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL,
    expires_at BIGINT NOT NULL,
    created_at BIGINT NOT NULL
  )`,"CREATE UNIQUE INDEX IF NOT EXISTS sessions_token_hash_idx ON sessions (token_hash)","CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions (user_id)",`CREATE TABLE IF NOT EXISTS customers (
    id TEXT PRIMARY KEY NOT NULL,
    workshop_id TEXT NOT NULL REFERENCES workshops(id) ON DELETE CASCADE,
    full_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT,
    privacy_accepted_at BIGINT,
    anonymized_at BIGINT,
    created_at BIGINT NOT NULL,
    updated_at BIGINT NOT NULL
  )`,"CREATE INDEX IF NOT EXISTS customers_workshop_idx ON customers (workshop_id)","CREATE INDEX IF NOT EXISTS customers_workshop_phone_idx ON customers (workshop_id, phone)",`CREATE TABLE IF NOT EXISTS vehicles (
    id TEXT PRIMARY KEY NOT NULL,
    workshop_id TEXT NOT NULL REFERENCES workshops(id) ON DELETE CASCADE,
    customer_id TEXT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    license_plate TEXT NOT NULL,
    make_model TEXT NOT NULL,
    year INTEGER,
    notes TEXT,
    created_at BIGINT NOT NULL,
    updated_at BIGINT NOT NULL
  )`,"CREATE UNIQUE INDEX IF NOT EXISTS vehicles_workshop_plate_idx ON vehicles (workshop_id, license_plate)","CREATE INDEX IF NOT EXISTS vehicles_customer_idx ON vehicles (customer_id)",`CREATE TABLE IF NOT EXISTS appointments (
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
  )`,"CREATE INDEX IF NOT EXISTS appointments_workshop_status_idx ON appointments (workshop_id, status)","CREATE INDEX IF NOT EXISTS appointments_workshop_date_idx ON appointments (workshop_id, scheduled_for)",`CREATE TABLE IF NOT EXISTS work_orders (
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
  )`,"CREATE INDEX IF NOT EXISTS work_orders_workshop_status_idx ON work_orders (workshop_id, status)","CREATE INDEX IF NOT EXISTS work_orders_vehicle_idx ON work_orders (vehicle_id)",`CREATE TABLE IF NOT EXISTS work_order_events (
    id TEXT PRIMARY KEY NOT NULL,
    workshop_id TEXT NOT NULL REFERENCES workshops(id) ON DELETE CASCADE,
    work_order_id TEXT NOT NULL REFERENCES work_orders(id) ON DELETE CASCADE,
    from_status TEXT,
    to_status TEXT,
    actor_type TEXT NOT NULL,
    event_type TEXT NOT NULL,
    note TEXT,
    created_at BIGINT NOT NULL
  )`,"CREATE INDEX IF NOT EXISTS work_order_events_order_idx ON work_order_events (work_order_id, created_at)","CREATE INDEX IF NOT EXISTS work_order_events_workshop_idx ON work_order_events (workshop_id)",`CREATE TABLE IF NOT EXISTS quotes (
    id TEXT PRIMARY KEY NOT NULL,
    workshop_id TEXT NOT NULL REFERENCES workshops(id) ON DELETE CASCADE,
    work_order_id TEXT NOT NULL REFERENCES work_orders(id) ON DELETE CASCADE,
    title TEXT NOT NULL DEFAULT 'Presupuesto de reparaci\xf3n',
    notes TEXT,
    status TEXT NOT NULL DEFAULT 'draft',
    total_cents INTEGER NOT NULL DEFAULT 0,
    sent_at BIGINT,
    responded_at BIGINT,
    responded_by_name TEXT,
    response_note TEXT,
    created_at BIGINT NOT NULL,
    updated_at BIGINT NOT NULL
  )`,"CREATE INDEX IF NOT EXISTS quotes_workshop_idx ON quotes (workshop_id)","CREATE INDEX IF NOT EXISTS quotes_work_order_idx ON quotes (work_order_id)",`CREATE TABLE IF NOT EXISTS quote_items (
    id TEXT PRIMARY KEY NOT NULL,
    workshop_id TEXT NOT NULL REFERENCES workshops(id) ON DELETE CASCADE,
    quote_id TEXT NOT NULL REFERENCES quotes(id) ON DELETE CASCADE,
    description TEXT NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 1,
    unit_price_cents INTEGER NOT NULL DEFAULT 0,
    line_total_cents INTEGER NOT NULL DEFAULT 0,
    sort_order INTEGER NOT NULL DEFAULT 0
  )`,"CREATE INDEX IF NOT EXISTS quote_items_quote_idx ON quote_items (quote_id)","CREATE INDEX IF NOT EXISTS quote_items_workshop_idx ON quote_items (workshop_id)",`CREATE TABLE IF NOT EXISTS tracking_links (
    id TEXT PRIMARY KEY NOT NULL,
    workshop_id TEXT NOT NULL REFERENCES workshops(id) ON DELETE CASCADE,
    work_order_id TEXT NOT NULL REFERENCES work_orders(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL,
    expires_at BIGINT NOT NULL,
    revoked_at BIGINT,
    last_accessed_at BIGINT,
    created_at BIGINT NOT NULL
  )`,"CREATE UNIQUE INDEX IF NOT EXISTS tracking_links_token_hash_idx ON tracking_links (token_hash)","CREATE INDEX IF NOT EXISTS tracking_links_order_idx ON tracking_links (work_order_id)","CREATE INDEX IF NOT EXISTS tracking_links_workshop_idx ON tracking_links (workshop_id)"]},74608:(a,b,c)=>{c.r(b),c.d(b,{appointments:()=>n,customers:()=>l,quoteItems:()=>r,quotes:()=>q,sessions:()=>k,trackingLinks:()=>s,users:()=>j,vehicles:()=>m,workOrderEvents:()=>p,workOrders:()=>o,workshops:()=>i});var d=c(3704),e=c(29745),f=c(84266),g=c(32269),h=c(65828);let i=(0,d.cJ)("workshops",{id:(0,e.Qq)("id").primaryKey(),name:(0,e.Qq)("name").notNull(),slug:(0,e.Qq)("slug").notNull(),phone:(0,e.Qq)("phone"),address:(0,e.Qq)("address"),openingHours:(0,e.Qq)("opening_hours"),isDemo:(0,f.nd)("is_demo").notNull().default(0),createdAt:(0,g.o)("created_at",{mode:"number"}).notNull(),updatedAt:(0,g.o)("updated_at",{mode:"number"}).notNull()},a=>[(0,h.GL)("workshops_slug_idx").on(a.slug)]),j=(0,d.cJ)("users",{id:(0,e.Qq)("id").primaryKey(),workshopId:(0,e.Qq)("workshop_id").notNull().references(()=>i.id,{onDelete:"cascade"}),email:(0,e.Qq)("email").notNull(),passwordHash:(0,e.Qq)("password_hash").notNull(),fullName:(0,e.Qq)("full_name").notNull(),role:(0,e.Qq)("role").notNull().default("owner"),createdAt:(0,g.o)("created_at",{mode:"number"}).notNull()},a=>[(0,h.GL)("users_email_idx").on(a.email),(0,h.Pe)("users_workshop_idx").on(a.workshopId)]),k=(0,d.cJ)("sessions",{id:(0,e.Qq)("id").primaryKey(),userId:(0,e.Qq)("user_id").notNull().references(()=>j.id,{onDelete:"cascade"}),tokenHash:(0,e.Qq)("token_hash").notNull(),expiresAt:(0,g.o)("expires_at",{mode:"number"}).notNull(),createdAt:(0,g.o)("created_at",{mode:"number"}).notNull()},a=>[(0,h.GL)("sessions_token_hash_idx").on(a.tokenHash),(0,h.Pe)("sessions_user_idx").on(a.userId)]),l=(0,d.cJ)("customers",{id:(0,e.Qq)("id").primaryKey(),workshopId:(0,e.Qq)("workshop_id").notNull().references(()=>i.id,{onDelete:"cascade"}),fullName:(0,e.Qq)("full_name").notNull(),phone:(0,e.Qq)("phone").notNull(),email:(0,e.Qq)("email"),privacyAcceptedAt:(0,g.o)("privacy_accepted_at",{mode:"number"}),anonymizedAt:(0,g.o)("anonymized_at",{mode:"number"}),createdAt:(0,g.o)("created_at",{mode:"number"}).notNull(),updatedAt:(0,g.o)("updated_at",{mode:"number"}).notNull()},a=>[(0,h.Pe)("customers_workshop_idx").on(a.workshopId),(0,h.Pe)("customers_workshop_phone_idx").on(a.workshopId,a.phone)]),m=(0,d.cJ)("vehicles",{id:(0,e.Qq)("id").primaryKey(),workshopId:(0,e.Qq)("workshop_id").notNull().references(()=>i.id,{onDelete:"cascade"}),customerId:(0,e.Qq)("customer_id").notNull().references(()=>l.id,{onDelete:"cascade"}),licensePlate:(0,e.Qq)("license_plate").notNull(),makeModel:(0,e.Qq)("make_model").notNull(),year:(0,f.nd)("year"),notes:(0,e.Qq)("notes"),createdAt:(0,g.o)("created_at",{mode:"number"}).notNull(),updatedAt:(0,g.o)("updated_at",{mode:"number"}).notNull()},a=>[(0,h.GL)("vehicles_workshop_plate_idx").on(a.workshopId,a.licensePlate),(0,h.Pe)("vehicles_customer_idx").on(a.customerId)]),n=(0,d.cJ)("appointments",{id:(0,e.Qq)("id").primaryKey(),workshopId:(0,e.Qq)("workshop_id").notNull().references(()=>i.id,{onDelete:"cascade"}),customerId:(0,e.Qq)("customer_id").notNull().references(()=>l.id,{onDelete:"cascade"}),vehicleId:(0,e.Qq)("vehicle_id").notNull().references(()=>m.id,{onDelete:"cascade"}),scheduledFor:(0,e.Qq)("scheduled_for").notNull(),reason:(0,e.Qq)("reason").notNull(),source:(0,e.Qq)("source").notNull().default("manual"),status:(0,e.Qq)("status").notNull().default("pending"),rejectionReason:(0,e.Qq)("rejection_reason"),createdAt:(0,g.o)("created_at",{mode:"number"}).notNull(),updatedAt:(0,g.o)("updated_at",{mode:"number"}).notNull()},a=>[(0,h.Pe)("appointments_workshop_status_idx").on(a.workshopId,a.status),(0,h.Pe)("appointments_workshop_date_idx").on(a.workshopId,a.scheduledFor)]),o=(0,d.cJ)("work_orders",{id:(0,e.Qq)("id").primaryKey(),workshopId:(0,e.Qq)("workshop_id").notNull().references(()=>i.id,{onDelete:"cascade"}),vehicleId:(0,e.Qq)("vehicle_id").notNull().references(()=>m.id,{onDelete:"cascade"}),appointmentId:(0,e.Qq)("appointment_id").references(()=>n.id,{onDelete:"set null"}),status:(0,e.Qq)("status").notNull().default("received"),summary:(0,e.Qq)("summary").notNull(),publicNote:(0,e.Qq)("public_note"),isArchived:(0,f.nd)("is_archived").notNull().default(0),createdAt:(0,g.o)("created_at",{mode:"number"}).notNull(),updatedAt:(0,g.o)("updated_at",{mode:"number"}).notNull(),closedAt:(0,g.o)("closed_at",{mode:"number"})},a=>[(0,h.Pe)("work_orders_workshop_status_idx").on(a.workshopId,a.status),(0,h.Pe)("work_orders_vehicle_idx").on(a.vehicleId)]),p=(0,d.cJ)("work_order_events",{id:(0,e.Qq)("id").primaryKey(),workshopId:(0,e.Qq)("workshop_id").notNull().references(()=>i.id,{onDelete:"cascade"}),workOrderId:(0,e.Qq)("work_order_id").notNull().references(()=>o.id,{onDelete:"cascade"}),fromStatus:(0,e.Qq)("from_status"),toStatus:(0,e.Qq)("to_status"),actorType:(0,e.Qq)("actor_type").notNull(),eventType:(0,e.Qq)("event_type").notNull(),note:(0,e.Qq)("note"),createdAt:(0,g.o)("created_at",{mode:"number"}).notNull()},a=>[(0,h.Pe)("work_order_events_order_idx").on(a.workOrderId,a.createdAt),(0,h.Pe)("work_order_events_workshop_idx").on(a.workshopId)]),q=(0,d.cJ)("quotes",{id:(0,e.Qq)("id").primaryKey(),workshopId:(0,e.Qq)("workshop_id").notNull().references(()=>i.id,{onDelete:"cascade"}),workOrderId:(0,e.Qq)("work_order_id").notNull().references(()=>o.id,{onDelete:"cascade"}),title:(0,e.Qq)("title").notNull().default("Presupuesto de reparaci\xf3n"),notes:(0,e.Qq)("notes"),status:(0,e.Qq)("status").notNull().default("draft"),totalCents:(0,f.nd)("total_cents").notNull().default(0),sentAt:(0,g.o)("sent_at",{mode:"number"}),respondedAt:(0,g.o)("responded_at",{mode:"number"}),respondedByName:(0,e.Qq)("responded_by_name"),responseNote:(0,e.Qq)("response_note"),createdAt:(0,g.o)("created_at",{mode:"number"}).notNull(),updatedAt:(0,g.o)("updated_at",{mode:"number"}).notNull()},a=>[(0,h.Pe)("quotes_workshop_idx").on(a.workshopId),(0,h.Pe)("quotes_work_order_idx").on(a.workOrderId)]),r=(0,d.cJ)("quote_items",{id:(0,e.Qq)("id").primaryKey(),workshopId:(0,e.Qq)("workshop_id").notNull().references(()=>i.id,{onDelete:"cascade"}),quoteId:(0,e.Qq)("quote_id").notNull().references(()=>q.id,{onDelete:"cascade"}),description:(0,e.Qq)("description").notNull(),quantity:(0,f.nd)("quantity").notNull().default(1),unitPriceCents:(0,f.nd)("unit_price_cents").notNull().default(0),lineTotalCents:(0,f.nd)("line_total_cents").notNull().default(0),sortOrder:(0,f.nd)("sort_order").notNull().default(0)},a=>[(0,h.Pe)("quote_items_quote_idx").on(a.quoteId),(0,h.Pe)("quote_items_workshop_idx").on(a.workshopId)]),s=(0,d.cJ)("tracking_links",{id:(0,e.Qq)("id").primaryKey(),workshopId:(0,e.Qq)("workshop_id").notNull().references(()=>i.id,{onDelete:"cascade"}),workOrderId:(0,e.Qq)("work_order_id").notNull().references(()=>o.id,{onDelete:"cascade"}),tokenHash:(0,e.Qq)("token_hash").notNull(),expiresAt:(0,g.o)("expires_at",{mode:"number"}).notNull(),revokedAt:(0,g.o)("revoked_at",{mode:"number"}),lastAccessedAt:(0,g.o)("last_accessed_at",{mode:"number"}),createdAt:(0,g.o)("created_at",{mode:"number"}).notNull()},a=>[(0,h.GL)("tracking_links_token_hash_idx").on(a.tokenHash),(0,h.Pe)("tracking_links_order_idx").on(a.workOrderId),(0,h.Pe)("tracking_links_workshop_idx").on(a.workshopId)])},77319:(a,b,c)=>{c.a(a,async(a,d)=>{try{c.d(b,{Lf:()=>m,MX:()=>n,wQ:()=>h});var e=c(64939),f=c(8593),g=c(70241),h=c(74608),i=a([e,f]);[e,f]=i.then?(await i)():i;let o=globalThis;function j(a){let b=(a??process.env.DATABASE_URL??"").trim();if(!b)throw Error("Falta la variable de entorno DATABASE_URL. Configura PostgreSQL en Render o en tu archivo .env local.");return b}async function k(a){for(let b of g.g)await a.query(b)}function l(a){let b=j(a);if(o.__kavanioPgPool&&o.__kavanioPgDb&&o.__kavanioPgUrl===b)return{pool:o.__kavanioPgPool,db:o.__kavanioPgDb,url:b};o.__kavanioPgPool&&(o.__kavanioPgPool.end().catch(()=>{}),o.__kavanioSchemaReady=void 0);let{pool:c,url:d}=function(a){let b=j(a),c=function(a){let b=process.env.DATABASE_SSL?.trim().toLowerCase();if("true"===b||"1"===b)return{rejectUnauthorized:!1};if("false"===b||"0"===b)return!1;try{let b=new URL(a),c=b.searchParams.get("sslmode")?.toLowerCase();if("disable"===c)return!1;if("require"===c||"no-verify"===c||"prefer"===c)return{rejectUnauthorized:!1};let d=b.hostname.toLowerCase();if("localhost"===d||"127.0.0.1"===d||"::1"===d||!d.includes("."))return!1;return{rejectUnauthorized:!1}}catch{return!1}}(b);return{pool:new e.Pool({connectionString:b,ssl:c,max:Number(process.env.DATABASE_POOL_MAX??10)||10,idleTimeoutMillis:3e4,connectionTimeoutMillis:15e3}),url:b}}(b),g=(0,f.fd)(c,{schema:h});return o.__kavanioPgPool=c,o.__kavanioPgDb=g,o.__kavanioPgUrl=d,{pool:c,db:g,url:d}}async function m(){let{pool:a,db:b}=l();return o.__kavanioSchemaReady||(o.__kavanioSchemaReady=k(a).catch(a=>{throw o.__kavanioSchemaReady=void 0,a})),await o.__kavanioSchemaReady,b}async function n(){let{pool:a}=l();o.__kavanioSchemaReady||(o.__kavanioSchemaReady=k(a).catch(a=>{throw o.__kavanioSchemaReady=void 0,a})),await o.__kavanioSchemaReady,await a.query("SELECT 1")}d()}catch(a){d(a)}})}};