"use strict";exports.id=913,exports.ids=[913],exports.modules={15995:(a,b,c)=>{c.d(b,{$C:()=>f,BE:()=>j,Er:()=>i,QK:()=>h,k4:()=>g});var d=c(77598),e=c.n(d);function f(){return e().randomUUID()}function g(a=32){return e().randomBytes(a).toString("base64url")}function h(a){return e().createHash("sha256").update(a).digest("hex")}function i(a){let b=e().randomBytes(16).toString("hex"),c=e().scryptSync(a,b,64,{N:16384,r:8,p:1}).toString("hex");return`scrypt$16384$8$1$${b}$${c}`}function j(a,b){let c=b.split("$");if(6!==c.length||"scrypt"!==c[0])return!1;let[,d,f,g,h,i]=c,j=Number(d),k=Number(f),l=Number(g);if(!j||!k||!l||!h||!i)return!1;try{let b=e().scryptSync(a,h,i.length/2,{N:j,r:k,p:l}),c=Buffer.from(i,"hex");if(b.length!==c.length)return!1;return e().timingSafeEqual(b,c)}catch{return!1}}},70401:(a,b,c)=>{c.d(b,{CJ:()=>k,Cv:()=>g,Gr:()=>d,IX:()=>h,Ss:()=>j,dc:()=>i,kw:()=>e,yz:()=>f});let d=["received","diagnosis","awaiting_quote_approval","awaiting_parts","in_repair","quality_check","ready_for_pickup"],e={received:{value:"received",label:"Recibido",shortLabel:"Recibido",description:"El coche ha llegado al taller y est\xe1 pendiente de revisi\xf3n.",badgeClass:"bg-slate-100 text-slate-800 border-slate-200",dotClass:"bg-slate-500",step:1},diagnosis:{value:"diagnosis",label:"Diagn\xf3stico",shortLabel:"Diagn\xf3stico",description:"El equipo est\xe1 revisando el veh\xedculo para localizar la aver\xeda.",badgeClass:"bg-sky-50 text-sky-800 border-sky-200",dotClass:"bg-sky-500",step:2},awaiting_quote_approval:{value:"awaiting_quote_approval",label:"Esperando aprobaci\xf3n de presupuesto",shortLabel:"Presupuesto",description:"Hemos preparado el presupuesto y esperamos tu respuesta para continuar.",badgeClass:"bg-amber-50 text-amber-900 border-amber-200",dotClass:"bg-amber-500",step:3},awaiting_parts:{value:"awaiting_parts",label:"Esperando piezas",shortLabel:"Piezas",description:"Estamos esperando la recepci\xf3n del recambio necesario.",badgeClass:"bg-orange-50 text-orange-900 border-orange-200",dotClass:"bg-orange-500",step:4},in_repair:{value:"in_repair",label:"En reparaci\xf3n",shortLabel:"Reparando",description:"Tu coche est\xe1 ahora mismo en manos del mec\xe1nico.",badgeClass:"bg-indigo-50 text-indigo-800 border-indigo-200",dotClass:"bg-indigo-600",step:5},quality_check:{value:"quality_check",label:"Control de calidad",shortLabel:"Control",description:"Estamos realizando las comprobaciones finales de seguridad.",badgeClass:"bg-violet-50 text-violet-800 border-violet-200",dotClass:"bg-violet-500",step:6},ready_for_pickup:{value:"ready_for_pickup",label:"Listo para recoger",shortLabel:"Listo",description:"\xa1Todo listo! Ya puedes pasar a recoger tu coche.",badgeClass:"bg-emerald-50 text-emerald-900 border-emerald-200",dotClass:"bg-emerald-600",step:7}},f=["draft","sent","approved","rejected"],g=Number(process.env.TRACKING_LINK_TTL_DAYS??30)||30,h="kavanio_session",i=12096e5;function j(a){return a.toUpperCase().replace(/[^A-Z0-9]/g,"")}function k(a){return a.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,48)||"taller"}},72879:(a,b,c)=>{c.d(b,{Lf:()=>C,wQ:()=>d});var d={};c.r(d),c.d(d,{appointments:()=>u,customers:()=>s,quoteItems:()=>y,quotes:()=>x,sessions:()=>r,trackingLinks:()=>z,users:()=>q,vehicles:()=>t,workOrderEvents:()=>w,workOrders:()=>v,workshops:()=>p});var e=c(73024),f=c.n(e),g=c(76760),h=c.n(g),i=c(87550),j=c.n(i),k=c(67329),l=c(12873),m=c(58040),n=c(20377),o=c(4035);let p=(0,l.D)("workshops",{id:(0,m.Qq)("id").primaryKey(),name:(0,m.Qq)("name").notNull(),slug:(0,m.Qq)("slug").notNull(),phone:(0,m.Qq)("phone"),address:(0,m.Qq)("address"),openingHours:(0,m.Qq)("opening_hours"),isDemo:(0,n.nd)("is_demo").notNull().default(0),createdAt:(0,n.nd)("created_at").notNull(),updatedAt:(0,n.nd)("updated_at").notNull()},a=>[(0,o.GL)("workshops_slug_idx").on(a.slug)]),q=(0,l.D)("users",{id:(0,m.Qq)("id").primaryKey(),workshopId:(0,m.Qq)("workshop_id").notNull().references(()=>p.id,{onDelete:"cascade"}),email:(0,m.Qq)("email").notNull(),passwordHash:(0,m.Qq)("password_hash").notNull(),fullName:(0,m.Qq)("full_name").notNull(),role:(0,m.Qq)("role").notNull().default("owner"),createdAt:(0,n.nd)("created_at").notNull()},a=>[(0,o.GL)("users_email_idx").on(a.email),(0,o.Pe)("users_workshop_idx").on(a.workshopId)]),r=(0,l.D)("sessions",{id:(0,m.Qq)("id").primaryKey(),userId:(0,m.Qq)("user_id").notNull().references(()=>q.id,{onDelete:"cascade"}),tokenHash:(0,m.Qq)("token_hash").notNull(),expiresAt:(0,n.nd)("expires_at").notNull(),createdAt:(0,n.nd)("created_at").notNull()},a=>[(0,o.GL)("sessions_token_hash_idx").on(a.tokenHash),(0,o.Pe)("sessions_user_idx").on(a.userId)]),s=(0,l.D)("customers",{id:(0,m.Qq)("id").primaryKey(),workshopId:(0,m.Qq)("workshop_id").notNull().references(()=>p.id,{onDelete:"cascade"}),fullName:(0,m.Qq)("full_name").notNull(),phone:(0,m.Qq)("phone").notNull(),email:(0,m.Qq)("email"),privacyAcceptedAt:(0,n.nd)("privacy_accepted_at"),anonymizedAt:(0,n.nd)("anonymized_at"),createdAt:(0,n.nd)("created_at").notNull(),updatedAt:(0,n.nd)("updated_at").notNull()},a=>[(0,o.Pe)("customers_workshop_idx").on(a.workshopId),(0,o.Pe)("customers_workshop_phone_idx").on(a.workshopId,a.phone)]),t=(0,l.D)("vehicles",{id:(0,m.Qq)("id").primaryKey(),workshopId:(0,m.Qq)("workshop_id").notNull().references(()=>p.id,{onDelete:"cascade"}),customerId:(0,m.Qq)("customer_id").notNull().references(()=>s.id,{onDelete:"cascade"}),licensePlate:(0,m.Qq)("license_plate").notNull(),makeModel:(0,m.Qq)("make_model").notNull(),year:(0,n.nd)("year"),notes:(0,m.Qq)("notes"),createdAt:(0,n.nd)("created_at").notNull(),updatedAt:(0,n.nd)("updated_at").notNull()},a=>[(0,o.GL)("vehicles_workshop_plate_idx").on(a.workshopId,a.licensePlate),(0,o.Pe)("vehicles_customer_idx").on(a.customerId)]),u=(0,l.D)("appointments",{id:(0,m.Qq)("id").primaryKey(),workshopId:(0,m.Qq)("workshop_id").notNull().references(()=>p.id,{onDelete:"cascade"}),customerId:(0,m.Qq)("customer_id").notNull().references(()=>s.id,{onDelete:"cascade"}),vehicleId:(0,m.Qq)("vehicle_id").notNull().references(()=>t.id,{onDelete:"cascade"}),scheduledFor:(0,m.Qq)("scheduled_for").notNull(),reason:(0,m.Qq)("reason").notNull(),source:(0,m.Qq)("source").notNull().default("manual"),status:(0,m.Qq)("status").notNull().default("pending"),rejectionReason:(0,m.Qq)("rejection_reason"),createdAt:(0,n.nd)("created_at").notNull(),updatedAt:(0,n.nd)("updated_at").notNull()},a=>[(0,o.Pe)("appointments_workshop_status_idx").on(a.workshopId,a.status),(0,o.Pe)("appointments_workshop_date_idx").on(a.workshopId,a.scheduledFor)]),v=(0,l.D)("work_orders",{id:(0,m.Qq)("id").primaryKey(),workshopId:(0,m.Qq)("workshop_id").notNull().references(()=>p.id,{onDelete:"cascade"}),vehicleId:(0,m.Qq)("vehicle_id").notNull().references(()=>t.id,{onDelete:"cascade"}),appointmentId:(0,m.Qq)("appointment_id").references(()=>u.id,{onDelete:"set null"}),status:(0,m.Qq)("status").notNull().default("received"),summary:(0,m.Qq)("summary").notNull(),publicNote:(0,m.Qq)("public_note"),isArchived:(0,n.nd)("is_archived").notNull().default(0),createdAt:(0,n.nd)("created_at").notNull(),updatedAt:(0,n.nd)("updated_at").notNull(),closedAt:(0,n.nd)("closed_at")},a=>[(0,o.Pe)("work_orders_workshop_status_idx").on(a.workshopId,a.status),(0,o.Pe)("work_orders_vehicle_idx").on(a.vehicleId)]),w=(0,l.D)("work_order_events",{id:(0,m.Qq)("id").primaryKey(),workshopId:(0,m.Qq)("workshop_id").notNull().references(()=>p.id,{onDelete:"cascade"}),workOrderId:(0,m.Qq)("work_order_id").notNull().references(()=>v.id,{onDelete:"cascade"}),fromStatus:(0,m.Qq)("from_status"),toStatus:(0,m.Qq)("to_status"),actorType:(0,m.Qq)("actor_type").notNull(),eventType:(0,m.Qq)("event_type").notNull(),note:(0,m.Qq)("note"),createdAt:(0,n.nd)("created_at").notNull()},a=>[(0,o.Pe)("work_order_events_order_idx").on(a.workOrderId,a.createdAt),(0,o.Pe)("work_order_events_workshop_idx").on(a.workshopId)]),x=(0,l.D)("quotes",{id:(0,m.Qq)("id").primaryKey(),workshopId:(0,m.Qq)("workshop_id").notNull().references(()=>p.id,{onDelete:"cascade"}),workOrderId:(0,m.Qq)("work_order_id").notNull().references(()=>v.id,{onDelete:"cascade"}),title:(0,m.Qq)("title").notNull().default("Presupuesto de reparaci\xf3n"),notes:(0,m.Qq)("notes"),status:(0,m.Qq)("status").notNull().default("draft"),totalCents:(0,n.nd)("total_cents").notNull().default(0),sentAt:(0,n.nd)("sent_at"),respondedAt:(0,n.nd)("responded_at"),respondedByName:(0,m.Qq)("responded_by_name"),responseNote:(0,m.Qq)("response_note"),createdAt:(0,n.nd)("created_at").notNull(),updatedAt:(0,n.nd)("updated_at").notNull()},a=>[(0,o.Pe)("quotes_workshop_idx").on(a.workshopId),(0,o.Pe)("quotes_work_order_idx").on(a.workOrderId)]),y=(0,l.D)("quote_items",{id:(0,m.Qq)("id").primaryKey(),workshopId:(0,m.Qq)("workshop_id").notNull().references(()=>p.id,{onDelete:"cascade"}),quoteId:(0,m.Qq)("quote_id").notNull().references(()=>x.id,{onDelete:"cascade"}),description:(0,m.Qq)("description").notNull(),quantity:(0,n.nd)("quantity").notNull().default(1),unitPriceCents:(0,n.nd)("unit_price_cents").notNull().default(0),lineTotalCents:(0,n.nd)("line_total_cents").notNull().default(0),sortOrder:(0,n.nd)("sort_order").notNull().default(0)},a=>[(0,o.Pe)("quote_items_quote_idx").on(a.quoteId),(0,o.Pe)("quote_items_workshop_idx").on(a.workshopId)]),z=(0,l.D)("tracking_links",{id:(0,m.Qq)("id").primaryKey(),workshopId:(0,m.Qq)("workshop_id").notNull().references(()=>p.id,{onDelete:"cascade"}),workOrderId:(0,m.Qq)("work_order_id").notNull().references(()=>v.id,{onDelete:"cascade"}),tokenHash:(0,m.Qq)("token_hash").notNull(),expiresAt:(0,n.nd)("expires_at").notNull(),revokedAt:(0,n.nd)("revoked_at"),lastAccessedAt:(0,n.nd)("last_accessed_at"),createdAt:(0,n.nd)("created_at").notNull()},a=>[(0,o.GL)("tracking_links_token_hash_idx").on(a.tokenHash),(0,o.Pe)("tracking_links_order_idx").on(a.workOrderId),(0,o.Pe)("tracking_links_workshop_idx").on(a.workshopId)]),A=globalThis;function B(a){let b=a??process.env.DATABASE_PATH??"./data/kavanio.db";return":memory:"===b?":memory:":h().isAbsolute(b)?b:h().resolve(process.cwd(),b)}function C(){return function(a){let b=B(void 0);if(A.__kavanioDb&&A.__kavanioSqlite&&A.__kavanioDbPath===b)return{db:A.__kavanioDb,sqlite:A.__kavanioSqlite,dbPath:b};if(A.__kavanioSqlite)try{A.__kavanioSqlite.close()}catch{}let c=function(a){let b=B(a);":memory:"!==b&&f().mkdirSync(h().dirname(b),{recursive:!0});let c=new(j())(b);return c.pragma("foreign_keys = ON"),c.memory||c.pragma("journal_mode = WAL"),c.pragma("busy_timeout = 5000"),c.exec(`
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
      title TEXT NOT NULL DEFAULT 'Presupuesto de reparaci\xf3n',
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
      FOREIGN KEY (work_order_id) REFERENCES work_orders(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS quotes_workshop_idx ON quotes (workshop_id);
    CREATE INDEX IF NOT EXISTS quotes_work_order_idx ON quotes (work_order_id);

    CREATE TABLE IF NOT EXISTS quote_items (
      id TEXT PRIMARY KEY NOT NULL,
      workshop_id TEXT NOT NULL,
      quote_id TEXT NOT NULL,
      description TEXT NOT NULL,
      quantity INTEGER NOT NULL DEFAULT 1,
      unit_price_cents INTEGER NOT NULL DEFAULT 0,
      line_total_cents INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (workshop_id) REFERENCES workshops(id) ON DELETE CASCADE,
      FOREIGN KEY (quote_id) REFERENCES quotes(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS quote_items_quote_idx ON quote_items (quote_id);
    CREATE INDEX IF NOT EXISTS quote_items_workshop_idx ON quote_items (workshop_id);

    CREATE TABLE IF NOT EXISTS tracking_links (
      id TEXT PRIMARY KEY NOT NULL,
      workshop_id TEXT NOT NULL,
      work_order_id TEXT NOT NULL,
      token_hash TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      revoked_at INTEGER,
      last_accessed_at INTEGER,
      created_at INTEGER NOT NULL,
      FOREIGN KEY (workshop_id) REFERENCES workshops(id) ON DELETE CASCADE,
      FOREIGN KEY (work_order_id) REFERENCES work_orders(id) ON DELETE CASCADE
    );
    CREATE UNIQUE INDEX IF NOT EXISTS tracking_links_token_hash_idx ON tracking_links (token_hash);
    CREATE INDEX IF NOT EXISTS tracking_links_order_idx ON tracking_links (work_order_id);
    CREATE INDEX IF NOT EXISTS tracking_links_workshop_idx ON tracking_links (workshop_id);
  `),{db:(0,k.f)(c,{schema:d}),sqlite:c,dbPath:b}}(b);return A.__kavanioSqlite=c.sqlite,A.__kavanioDb=c.db,A.__kavanioDbPath=c.dbPath,c}().db}}};