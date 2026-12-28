import { and, asc, desc, eq, ilike, isNull, or } from "drizzle-orm";
import { schema, type AppDatabase, type AppTransaction } from "@/db";
import {
  DEFAULT_TRACKING_LINK_TTL_DAYS,
  WORK_ORDER_STATUS_META,
  normalizePlate,
  slugifyWorkshopName,
  type AppointmentStatus,
  type QuoteStatus,
  type WorkOrderStatus,
} from "./constants";
import {
  generateId,
  generateOpaqueToken,
  hashPassword,
  hashToken,
  verifyPassword,
} from "./crypto";

export class AppError extends Error {
  status: number;
  code?: string;

  constructor(message: string, status = 400, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

/* -------------------------------------------------------------------------- */
/* Autenticación y gestión de taller                                          */
/* -------------------------------------------------------------------------- */

async function generateUniqueSlug(
  db: AppDatabase,
  baseName: string
): Promise<string> {
  const base = slugifyWorkshopName(baseName);
  let candidate = base;
  let suffix = 1;
  while (true) {
    const [existing] = await db
      .select({ id: schema.workshops.id })
      .from(schema.workshops)
      .where(eq(schema.workshops.slug, candidate))
      .limit(1);
    if (!existing) return candidate;
    suffix += 1;
    candidate = `${base}-${suffix}`;
  }
}

export async function registerWorkshop(
  db: AppDatabase,
  input: {
    workshopName: string;
    ownerName: string;
    email: string;
    password: string;
    phone?: string;
    isDemo?: boolean;
  }
) {
  const email = input.email.trim().toLowerCase();
  const [existing] = await db
    .select({ id: schema.users.id })
    .from(schema.users)
    .where(eq(schema.users.email, email))
    .limit(1);

  if (existing) {
    throw new AppError(
      "Ya existe una cuenta registrada con ese correo electrónico.",
      409,
      "EMAIL_IN_USE"
    );
  }

  const now = Date.now();
  const workshopId = generateId();
  const userId = generateId();
  const slug = await generateUniqueSlug(db, input.workshopName);
  const passwordHash = hashPassword(input.password);

  await db.transaction(async (tx) => {
    await tx.insert(schema.workshops).values({
      id: workshopId,
      name: input.workshopName.trim(),
      slug,
      phone: input.phone?.trim() || null,
      address: null,
      openingHours: null,
      isDemo: input.isDemo ? 1 : 0,
      createdAt: now,
      updatedAt: now,
    });

    await tx.insert(schema.users).values({
      id: userId,
      workshopId,
      email,
      passwordHash,
      fullName: input.ownerName.trim(),
      role: "owner",
      createdAt: now,
    });
  });

  return {
    workshopId,
    userId,
    slug,
    email,
    workshopName: input.workshopName.trim(),
  };
}

export async function authenticateUser(
  db: AppDatabase,
  emailInput: string,
  password: string
) {
  const email = emailInput.trim().toLowerCase();
  const [user] = await db
    .select({
      id: schema.users.id,
      workshopId: schema.users.workshopId,
      email: schema.users.email,
      passwordHash: schema.users.passwordHash,
      fullName: schema.users.fullName,
      role: schema.users.role,
    })
    .from(schema.users)
    .where(eq(schema.users.email, email))
    .limit(1);

  if (!user || !verifyPassword(password, user.passwordHash)) {
    throw new AppError(
      "Correo o contraseña incorrectos.",
      401,
      "INVALID_CREDENTIALS"
    );
  }

  return {
    id: user.id,
    workshopId: user.workshopId,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
  };
}

export async function getWorkshopById(db: AppDatabase, workshopId: string) {
  const [workshop] = await db
    .select()
    .from(schema.workshops)
    .where(eq(schema.workshops.id, workshopId))
    .limit(1);
  if (!workshop) {
    throw new AppError("Taller no encontrado.", 404);
  }
  return workshop;
}

export async function getPublicWorkshopBySlug(db: AppDatabase, slug: string) {
  const [workshop] = await db
    .select({
      id: schema.workshops.id,
      name: schema.workshops.name,
      slug: schema.workshops.slug,
      phone: schema.workshops.phone,
      address: schema.workshops.address,
      openingHours: schema.workshops.openingHours,
      isDemo: schema.workshops.isDemo,
    })
    .from(schema.workshops)
    .where(eq(schema.workshops.slug, slug))
    .limit(1);

  return workshop ?? null;
}

export async function updateWorkshopSettings(
  db: AppDatabase,
  workshopId: string,
  input: {
    name: string;
    phone?: string;
    address?: string;
    openingHours?: string;
  }
) {
  const now = Date.now();
  const updated = await db
    .update(schema.workshops)
    .set({
      name: input.name.trim(),
      phone: input.phone?.trim() || null,
      address: input.address?.trim() || null,
      openingHours: input.openingHours?.trim() || null,
      updatedAt: now,
    })
    .where(eq(schema.workshops.id, workshopId))
    .returning({ id: schema.workshops.id });

  if (updated.length === 0) {
    throw new AppError("Taller no encontrado.", 404);
  }
  return getWorkshopById(db, workshopId);
}

/* -------------------------------------------------------------------------- */
/* Helpers internos para cliente + vehículo (aislados por workshopId)         */
/* -------------------------------------------------------------------------- */

async function upsertCustomerAndVehicle(
  tx: AppTransaction,
  workshopId: string,
  input: {
    customerName: string;
    customerPhone: string;
    customerEmail?: string;
    licensePlate: string;
    makeModel: string;
    year?: number | null;
    privacyAccepted?: boolean;
  }
) {
  const now = Date.now();
  const plate = normalizePlate(input.licensePlate);
  const phone = input.customerPhone.trim();
  const email = input.customerEmail?.trim().toLowerCase() || null;

  // 1) Si el vehículo ya existe en ESTE taller, lo reutilizamos y actualizamos lo mínimo
  const [existingVehicle] = await tx
    .select()
    .from(schema.vehicles)
    .where(
      and(
        eq(schema.vehicles.workshopId, workshopId),
        eq(schema.vehicles.licensePlate, plate)
      )
    )
    .limit(1);

  if (existingVehicle) {
    const [existingCustomer] = await tx
      .select()
      .from(schema.customers)
      .where(
        and(
          eq(schema.customers.id, existingVehicle.customerId),
          eq(schema.customers.workshopId, workshopId)
        )
      )
      .limit(1);

    if (existingCustomer && !existingCustomer.anonymizedAt) {
      await tx
        .update(schema.customers)
        .set({
          fullName: input.customerName.trim(),
          phone,
          email: email ?? existingCustomer.email,
          privacyAcceptedAt: input.privacyAccepted
            ? existingCustomer.privacyAcceptedAt ?? now
            : existingCustomer.privacyAcceptedAt,
          updatedAt: now,
        })
        .where(
          and(
            eq(schema.customers.id, existingCustomer.id),
            eq(schema.customers.workshopId, workshopId)
          )
        );

      await tx
        .update(schema.vehicles)
        .set({
          makeModel: input.makeModel.trim(),
          year: input.year ?? existingVehicle.year,
          updatedAt: now,
        })
        .where(
          and(
            eq(schema.vehicles.id, existingVehicle.id),
            eq(schema.vehicles.workshopId, workshopId)
          )
        );

      return { customerId: existingCustomer.id, vehicleId: existingVehicle.id };
    }

    // Si el cliente anterior fue anonimizado por RGPD, creamos una nueva ficha de cliente
    const newCustomerId = generateId();
    await tx.insert(schema.customers).values({
      id: newCustomerId,
      workshopId,
      fullName: input.customerName.trim(),
      phone,
      email,
      privacyAcceptedAt: input.privacyAccepted ? now : null,
      createdAt: now,
      updatedAt: now,
    });

    await tx
      .update(schema.vehicles)
      .set({
        customerId: newCustomerId,
        makeModel: input.makeModel.trim(),
        year: input.year ?? existingVehicle.year,
        updatedAt: now,
      })
      .where(
        and(
          eq(schema.vehicles.id, existingVehicle.id),
          eq(schema.vehicles.workshopId, workshopId)
        )
      );

    return { customerId: newCustomerId, vehicleId: existingVehicle.id };
  }

  // 2) Buscar cliente activo por teléfono dentro de ESTE taller
  const [existingCustomer] = await tx
    .select()
    .from(schema.customers)
    .where(
      and(
        eq(schema.customers.workshopId, workshopId),
        eq(schema.customers.phone, phone),
        isNull(schema.customers.anonymizedAt)
      )
    )
    .limit(1);

  let customerId: string;
  if (existingCustomer) {
    customerId = existingCustomer.id;
    await tx
      .update(schema.customers)
      .set({
        fullName: input.customerName.trim(),
        email: email ?? existingCustomer.email,
        privacyAcceptedAt: input.privacyAccepted
          ? existingCustomer.privacyAcceptedAt ?? now
          : existingCustomer.privacyAcceptedAt,
        updatedAt: now,
      })
      .where(
        and(
          eq(schema.customers.id, customerId),
          eq(schema.customers.workshopId, workshopId)
        )
      );
  } else {
    customerId = generateId();
    await tx.insert(schema.customers).values({
      id: customerId,
      workshopId,
      fullName: input.customerName.trim(),
      phone,
      email,
      privacyAcceptedAt: input.privacyAccepted ? now : null,
      createdAt: now,
      updatedAt: now,
    });
  }

  const vehicleId = generateId();
  await tx.insert(schema.vehicles).values({
    id: vehicleId,
    workshopId,
    customerId,
    licensePlate: plate,
    makeModel: input.makeModel.trim(),
    year: input.year ?? null,
    notes: null,
    createdAt: now,
    updatedAt: now,
  });

  return { customerId, vehicleId };
}

/* -------------------------------------------------------------------------- */
/* Búsqueda rápida de cliente/vehículo (<30 s al registrar coche habitual)    */
/* -------------------------------------------------------------------------- */

export async function searchVehiclesAndCustomers(
  db: AppDatabase,
  workshopId: string,
  queryRaw: string
) {
  const q = queryRaw.trim();
  if (!q) return [];
  const plateQ = `%${normalizePlate(q)}%`;
  const textQ = `%${q}%`;

  const rows = await db
    .select({
      vehicleId: schema.vehicles.id,
      licensePlate: schema.vehicles.licensePlate,
      makeModel: schema.vehicles.makeModel,
      year: schema.vehicles.year,
      customerId: schema.customers.id,
      customerName: schema.customers.fullName,
      customerPhone: schema.customers.phone,
      customerEmail: schema.customers.email,
    })
    .from(schema.vehicles)
    .innerJoin(
      schema.customers,
      eq(schema.vehicles.customerId, schema.customers.id)
    )
    .where(
      and(
        eq(schema.vehicles.workshopId, workshopId),
        eq(schema.customers.workshopId, workshopId),
        isNull(schema.customers.anonymizedAt),
        or(
          ilike(schema.vehicles.licensePlate, plateQ),
          ilike(schema.customers.phone, textQ),
          ilike(schema.customers.fullName, textQ)
        )
      )
    )
    .limit(8);

  return rows;
}

/* -------------------------------------------------------------------------- */
/* Órdenes de trabajo / Coches en el taller                                   */
/* -------------------------------------------------------------------------- */

export async function createWorkOrder(
  db: AppDatabase,
  workshopId: string,
  input: {
    customerName: string;
    customerPhone: string;
    customerEmail?: string;
    licensePlate: string;
    makeModel: string;
    year?: number | null;
    summary: string;
    publicNote?: string;
    appointmentId?: string | null;
    createTrackingLink?: boolean;
  }
) {
  const now = Date.now();
  const workOrderId = generateId();
  let trackingToken: string | null = null;
  let trackingExpiresAt: number | null = null;

  await db.transaction(async (tx) => {
    const { vehicleId } = await upsertCustomerAndVehicle(
      tx,
      workshopId,
      input
    );

    await tx.insert(schema.workOrders).values({
      id: workOrderId,
      workshopId,
      vehicleId,
      appointmentId: input.appointmentId ?? null,
      status: "received",
      summary: input.summary.trim(),
      publicNote: input.publicNote?.trim() || null,
      isArchived: 0,
      createdAt: now,
      updatedAt: now,
      closedAt: null,
    });

    await tx.insert(schema.workOrderEvents).values({
      id: generateId(),
      workshopId,
      workOrderId,
      fromStatus: null,
      toStatus: "received",
      actorType: "workshop",
      eventType: "status_change",
      note: "Coche recibido en el taller.",
      createdAt: now,
    });

    if (input.createTrackingLink !== false) {
      trackingToken = generateOpaqueToken(32);
      trackingExpiresAt = now + DEFAULT_TRACKING_LINK_TTL_DAYS * 86400 * 1000;
      await tx.insert(schema.trackingLinks).values({
        id: generateId(),
        workshopId,
        workOrderId,
        tokenHash: hashToken(trackingToken),
        expiresAt: trackingExpiresAt,
        revokedAt: null,
        lastAccessedAt: null,
        createdAt: now,
      });

      await tx.insert(schema.workOrderEvents).values({
        id: generateId(),
        workshopId,
        workOrderId,
        fromStatus: null,
        toStatus: null,
        actorType: "workshop",
        eventType: "link_created",
        note: "Enlace seguro de seguimiento generado.",
        createdAt: now,
      });
    }
  });

  return {
    workOrderId,
    trackingToken,
    trackingExpiresAt,
  };
}

export async function listWorkOrders(
  db: AppDatabase,
  workshopId: string,
  options?: { status?: WorkOrderStatus; includeArchived?: boolean }
) {
  const conditions = [eq(schema.workOrders.workshopId, workshopId)];
  if (options?.status) {
    conditions.push(eq(schema.workOrders.status, options.status));
  }
  if (!options?.includeArchived) {
    conditions.push(eq(schema.workOrders.isArchived, 0));
  }

  const rows = await db
    .select({
      id: schema.workOrders.id,
      status: schema.workOrders.status,
      summary: schema.workOrders.summary,
      publicNote: schema.workOrders.publicNote,
      isArchived: schema.workOrders.isArchived,
      createdAt: schema.workOrders.createdAt,
      updatedAt: schema.workOrders.updatedAt,
      vehicleId: schema.vehicles.id,
      licensePlate: schema.vehicles.licensePlate,
      makeModel: schema.vehicles.makeModel,
      year: schema.vehicles.year,
      customerId: schema.customers.id,
      customerName: schema.customers.fullName,
      customerPhone: schema.customers.phone,
      customerAnonymizedAt: schema.customers.anonymizedAt,
    })
    .from(schema.workOrders)
    .innerJoin(
      schema.vehicles,
      eq(schema.workOrders.vehicleId, schema.vehicles.id)
    )
    .innerJoin(
      schema.customers,
      eq(schema.vehicles.customerId, schema.customers.id)
    )
    .where(and(...conditions))
    .orderBy(desc(schema.workOrders.updatedAt));

  return Promise.all(
    rows.map(async (r) => {
      const [latestQuote] = await db
        .select({
          id: schema.quotes.id,
          status: schema.quotes.status,
          totalCents: schema.quotes.totalCents,
        })
        .from(schema.quotes)
        .where(
          and(
            eq(schema.quotes.workOrderId, r.id),
            eq(schema.quotes.workshopId, workshopId)
          )
        )
        .orderBy(desc(schema.quotes.updatedAt))
        .limit(1);

      return {
        ...r,
        status: r.status as WorkOrderStatus,
        isArchived: Boolean(r.isArchived),
        latestQuote: latestQuote ?? null,
      };
    })
  );
}

export async function getWorkOrderDetail(
  db: AppDatabase,
  workshopId: string,
  workOrderId: string
) {
  const [row] = await db
    .select({
      id: schema.workOrders.id,
      workshopId: schema.workOrders.workshopId,
      status: schema.workOrders.status,
      summary: schema.workOrders.summary,
      publicNote: schema.workOrders.publicNote,
      appointmentId: schema.workOrders.appointmentId,
      isArchived: schema.workOrders.isArchived,
      createdAt: schema.workOrders.createdAt,
      updatedAt: schema.workOrders.updatedAt,
      closedAt: schema.workOrders.closedAt,
      vehicleId: schema.vehicles.id,
      licensePlate: schema.vehicles.licensePlate,
      makeModel: schema.vehicles.makeModel,
      year: schema.vehicles.year,
      customerId: schema.customers.id,
      customerName: schema.customers.fullName,
      customerPhone: schema.customers.phone,
      customerEmail: schema.customers.email,
      customerAnonymizedAt: schema.customers.anonymizedAt,
    })
    .from(schema.workOrders)
    .innerJoin(
      schema.vehicles,
      eq(schema.workOrders.vehicleId, schema.vehicles.id)
    )
    .innerJoin(
      schema.customers,
      eq(schema.vehicles.customerId, schema.customers.id)
    )
    .where(
      and(
        eq(schema.workOrders.id, workOrderId),
        eq(schema.workOrders.workshopId, workshopId)
      )
    )
    .limit(1);

  if (!row) {
    throw new AppError("Coche u orden de trabajo no encontrada.", 404);
  }

  const events = await db
    .select()
    .from(schema.workOrderEvents)
    .where(
      and(
        eq(schema.workOrderEvents.workOrderId, workOrderId),
        eq(schema.workOrderEvents.workshopId, workshopId)
      )
    )
    .orderBy(desc(schema.workOrderEvents.createdAt));

  const rawQuotes = await db
    .select()
    .from(schema.quotes)
    .where(
      and(
        eq(schema.quotes.workOrderId, workOrderId),
        eq(schema.quotes.workshopId, workshopId)
      )
    )
    .orderBy(desc(schema.quotes.updatedAt));

  const quotesList = await Promise.all(
    rawQuotes.map(async (q) => {
      const items = await db
        .select()
        .from(schema.quoteItems)
        .where(
          and(
            eq(schema.quoteItems.quoteId, q.id),
            eq(schema.quoteItems.workshopId, workshopId)
          )
        )
        .orderBy(asc(schema.quoteItems.sortOrder));
      return {
        ...q,
        status: q.status as QuoteStatus,
        items,
      };
    })
  );

  const links = await db
    .select({
      id: schema.trackingLinks.id,
      expiresAt: schema.trackingLinks.expiresAt,
      revokedAt: schema.trackingLinks.revokedAt,
      lastAccessedAt: schema.trackingLinks.lastAccessedAt,
      createdAt: schema.trackingLinks.createdAt,
    })
    .from(schema.trackingLinks)
    .where(
      and(
        eq(schema.trackingLinks.workOrderId, workOrderId),
        eq(schema.trackingLinks.workshopId, workshopId)
      )
    )
    .orderBy(desc(schema.trackingLinks.createdAt));

  return {
    ...row,
    status: row.status as WorkOrderStatus,
    isArchived: Boolean(row.isArchived),
    events,
    quotes: quotesList,
    links,
  };
}

export async function updateWorkOrderStatus(
  db: AppDatabase,
  workshopId: string,
  workOrderId: string,
  input: {
    status: WorkOrderStatus;
    publicNote?: string;
    eventNote?: string;
  }
) {
  const [existing] = await db
    .select()
    .from(schema.workOrders)
    .where(
      and(
        eq(schema.workOrders.id, workOrderId),
        eq(schema.workOrders.workshopId, workshopId)
      )
    )
    .limit(1);

  if (!existing) {
    throw new AppError("Orden de trabajo no encontrada.", 404);
  }

  const now = Date.now();
  const nextPublicNote =
    input.publicNote !== undefined
      ? input.publicNote.trim() || null
      : existing.publicNote;

  await db.transaction(async (tx) => {
    await tx
      .update(schema.workOrders)
      .set({
        status: input.status,
        publicNote: nextPublicNote,
        updatedAt: now,
      })
      .where(
        and(
          eq(schema.workOrders.id, workOrderId),
          eq(schema.workOrders.workshopId, workshopId)
        )
      );

    const statusChanged = existing.status !== input.status;
    if (statusChanged || input.eventNote?.trim()) {
      await tx.insert(schema.workOrderEvents).values({
        id: generateId(),
        workshopId,
        workOrderId,
        fromStatus: existing.status,
        toStatus: input.status,
        actorType: "workshop",
        eventType: statusChanged ? "status_change" : "note",
        note:
          input.eventNote?.trim() ||
          `Estado actualizado a «${WORK_ORDER_STATUS_META[input.status].label}».`,
        createdAt: now,
      });
    }
  });

  return { id: workOrderId, status: input.status, publicNote: nextPublicNote };
}

export async function setWorkOrderArchived(
  db: AppDatabase,
  workshopId: string,
  workOrderId: string,
  archived: boolean
) {
  const now = Date.now();
  const updated = await db
    .update(schema.workOrders)
    .set({
      isArchived: archived ? 1 : 0,
      closedAt: archived ? now : null,
      updatedAt: now,
    })
    .where(
      and(
        eq(schema.workOrders.id, workOrderId),
        eq(schema.workOrders.workshopId, workshopId)
      )
    )
    .returning({ id: schema.workOrders.id });

  if (updated.length === 0) {
    throw new AppError("Orden de trabajo no encontrada.", 404);
  }
  return { id: workOrderId, isArchived: archived };
}

/* -------------------------------------------------------------------------- */
/* Citas y solicitudes públicas                                               */
/* -------------------------------------------------------------------------- */

export async function createAppointment(
  db: AppDatabase,
  workshopId: string,
  input: {
    customerName: string;
    customerPhone: string;
    customerEmail?: string;
    licensePlate: string;
    makeModel: string;
    scheduledFor: string;
    reason: string;
    source: "manual" | "public_request";
    privacyAccepted?: boolean;
  }
) {
  const now = Date.now();
  const appointmentId = generateId();
  const initialStatus: AppointmentStatus =
    input.source === "manual" ? "accepted" : "pending";

  await db.transaction(async (tx) => {
    const { customerId, vehicleId } = await upsertCustomerAndVehicle(
      tx,
      workshopId,
      {
        customerName: input.customerName,
        customerPhone: input.customerPhone,
        customerEmail: input.customerEmail,
        licensePlate: input.licensePlate,
        makeModel: input.makeModel,
        privacyAccepted: input.privacyAccepted,
      }
    );

    await tx.insert(schema.appointments).values({
      id: appointmentId,
      workshopId,
      customerId,
      vehicleId,
      scheduledFor: input.scheduledFor,
      reason: input.reason.trim(),
      source: input.source,
      status: initialStatus,
      rejectionReason: null,
      createdAt: now,
      updatedAt: now,
    });
  });

  return { appointmentId, status: initialStatus };
}

export async function listAppointments(db: AppDatabase, workshopId: string) {
  const rows = await db
    .select({
      id: schema.appointments.id,
      scheduledFor: schema.appointments.scheduledFor,
      reason: schema.appointments.reason,
      source: schema.appointments.source,
      status: schema.appointments.status,
      rejectionReason: schema.appointments.rejectionReason,
      createdAt: schema.appointments.createdAt,
      updatedAt: schema.appointments.updatedAt,
      customerId: schema.customers.id,
      customerName: schema.customers.fullName,
      customerPhone: schema.customers.phone,
      customerEmail: schema.customers.email,
      vehicleId: schema.vehicles.id,
      licensePlate: schema.vehicles.licensePlate,
      makeModel: schema.vehicles.makeModel,
    })
    .from(schema.appointments)
    .innerJoin(
      schema.customers,
      eq(schema.appointments.customerId, schema.customers.id)
    )
    .innerJoin(
      schema.vehicles,
      eq(schema.appointments.vehicleId, schema.vehicles.id)
    )
    .where(eq(schema.appointments.workshopId, workshopId))
    .orderBy(asc(schema.appointments.scheduledFor));

  return rows.map((r) => ({
    ...r,
    status: r.status as AppointmentStatus,
    source: r.source as "manual" | "public_request",
  }));
}

export async function performAppointmentAction(
  db: AppDatabase,
  workshopId: string,
  appointmentId: string,
  input:
    | { action: "accept" }
    | { action: "reject"; reason: string }
    | { action: "reschedule"; scheduledFor: string }
    | { action: "cancel" }
    | { action: "convert_to_work_order" }
) {
  const [appt] = await db
    .select({
      id: schema.appointments.id,
      status: schema.appointments.status,
      reason: schema.appointments.reason,
      scheduledFor: schema.appointments.scheduledFor,
      customerId: schema.customers.id,
      customerName: schema.customers.fullName,
      customerPhone: schema.customers.phone,
      customerEmail: schema.customers.email,
      vehicleId: schema.vehicles.id,
      licensePlate: schema.vehicles.licensePlate,
      makeModel: schema.vehicles.makeModel,
    })
    .from(schema.appointments)
    .innerJoin(
      schema.customers,
      eq(schema.appointments.customerId, schema.customers.id)
    )
    .innerJoin(
      schema.vehicles,
      eq(schema.appointments.vehicleId, schema.vehicles.id)
    )
    .where(
      and(
        eq(schema.appointments.id, appointmentId),
        eq(schema.appointments.workshopId, workshopId)
      )
    )
    .limit(1);

  if (!appt) {
    throw new AppError("Cita no encontrada.", 404);
  }

  const now = Date.now();

  if (input.action === "accept") {
    await db
      .update(schema.appointments)
      .set({ status: "accepted", rejectionReason: null, updatedAt: now })
      .where(
        and(
          eq(schema.appointments.id, appointmentId),
          eq(schema.appointments.workshopId, workshopId)
        )
      );
    return { status: "accepted" as AppointmentStatus };
  }

  if (input.action === "reject") {
    await db
      .update(schema.appointments)
      .set({
        status: "rejected",
        rejectionReason: input.reason.trim(),
        updatedAt: now,
      })
      .where(
        and(
          eq(schema.appointments.id, appointmentId),
          eq(schema.appointments.workshopId, workshopId)
        )
      );
    return {
      status: "rejected" as AppointmentStatus,
      rejectionReason: input.reason.trim(),
    };
  }

  if (input.action === "reschedule") {
    await db
      .update(schema.appointments)
      .set({
        scheduledFor: input.scheduledFor,
        status: appt.status === "pending" ? "accepted" : appt.status,
        updatedAt: now,
      })
      .where(
        and(
          eq(schema.appointments.id, appointmentId),
          eq(schema.appointments.workshopId, workshopId)
        )
      );
    return {
      scheduledFor: input.scheduledFor,
      status: (appt.status === "pending"
        ? "accepted"
        : appt.status) as AppointmentStatus,
    };
  }

  if (input.action === "cancel") {
    await db
      .update(schema.appointments)
      .set({ status: "cancelled", updatedAt: now })
      .where(
        and(
          eq(schema.appointments.id, appointmentId),
          eq(schema.appointments.workshopId, workshopId)
        )
      );
    return { status: "cancelled" as AppointmentStatus };
  }

  // convert_to_work_order
  const created = await createWorkOrder(db, workshopId, {
    customerName: appt.customerName,
    customerPhone: appt.customerPhone,
    customerEmail: appt.customerEmail ?? undefined,
    licensePlate: appt.licensePlate,
    makeModel: appt.makeModel,
    summary: appt.reason,
    appointmentId: appt.id,
    createTrackingLink: true,
  });

  await db
    .update(schema.appointments)
    .set({ status: "completed", updatedAt: now })
    .where(
      and(
        eq(schema.appointments.id, appointmentId),
        eq(schema.appointments.workshopId, workshopId)
      )
    );

  return {
    status: "completed" as AppointmentStatus,
    workOrderId: created.workOrderId,
    trackingToken: created.trackingToken,
  };
}

/* -------------------------------------------------------------------------- */
/* Presupuestos por partidas (total siempre calculado en servidor)            */
/* -------------------------------------------------------------------------- */

export async function saveQuoteForWorkOrder(
  db: AppDatabase,
  workshopId: string,
  workOrderId: string,
  input: {
    quoteId?: string;
    title: string;
    notes?: string;
    items: Array<{
      description: string;
      quantity: number;
      unitPriceEuros: number;
    }>;
    sendNow?: boolean;
  }
) {
  const [workOrder] = await db
    .select()
    .from(schema.workOrders)
    .where(
      and(
        eq(schema.workOrders.id, workOrderId),
        eq(schema.workOrders.workshopId, workshopId)
      )
    )
    .limit(1);

  if (!workOrder) {
    throw new AppError("Orden de trabajo no encontrada.", 404);
  }

  const normalizedItems = input.items.map((item, idx) => {
    const unitPriceCents = Math.round(item.unitPriceEuros * 100);
    const lineTotalCents = unitPriceCents * item.quantity;
    return {
      description: item.description.trim(),
      quantity: item.quantity,
      unitPriceCents,
      lineTotalCents,
      sortOrder: idx,
    };
  });

  const totalCents = normalizedItems.reduce(
    (sum, item) => sum + item.lineTotalCents,
    0
  );
  const now = Date.now();
  let finalQuoteId = input.quoteId ?? generateId();

  await db.transaction(async (tx) => {
    if (input.quoteId) {
      const [existingQuote] = await tx
        .select()
        .from(schema.quotes)
        .where(
          and(
            eq(schema.quotes.id, input.quoteId),
            eq(schema.quotes.workOrderId, workOrderId),
            eq(schema.quotes.workshopId, workshopId)
          )
        )
        .limit(1);

      if (!existingQuote) {
        throw new AppError("Presupuesto no encontrado.", 404);
      }
      if (existingQuote.status !== "draft") {
        throw new AppError(
          "Solo se puede editar un presupuesto en borrador. Crea una nueva versión si necesitas cambiarlo.",
          409
        );
      }

      await tx
        .update(schema.quotes)
        .set({
          title: input.title.trim(),
          notes: input.notes?.trim() || null,
          totalCents,
          status: input.sendNow ? "sent" : "draft",
          sentAt: input.sendNow ? now : null,
          updatedAt: now,
        })
        .where(
          and(
            eq(schema.quotes.id, existingQuote.id),
            eq(schema.quotes.workshopId, workshopId)
          )
        );

      await tx
        .delete(schema.quoteItems)
        .where(
          and(
            eq(schema.quoteItems.quoteId, existingQuote.id),
            eq(schema.quoteItems.workshopId, workshopId)
          )
        );

      finalQuoteId = existingQuote.id;
    } else {
      await tx.insert(schema.quotes).values({
        id: finalQuoteId,
        workshopId,
        workOrderId,
        title: input.title.trim(),
        notes: input.notes?.trim() || null,
        status: input.sendNow ? "sent" : "draft",
        totalCents,
        sentAt: input.sendNow ? now : null,
        respondedAt: null,
        respondedByName: null,
        responseNote: null,
        createdAt: now,
        updatedAt: now,
      });
    }

    for (const item of normalizedItems) {
      await tx.insert(schema.quoteItems).values({
        id: generateId(),
        workshopId,
        quoteId: finalQuoteId,
        description: item.description,
        quantity: item.quantity,
        unitPriceCents: item.unitPriceCents,
        lineTotalCents: item.lineTotalCents,
        sortOrder: item.sortOrder,
      });
    }

    if (input.sendNow) {
      // Actualizamos el estado del coche automáticamente a esperando aprobación
      const prevStatus = workOrder.status;
      await tx
        .update(schema.workOrders)
        .set({
          status: "awaiting_quote_approval",
          updatedAt: now,
        })
        .where(
          and(
            eq(schema.workOrders.id, workOrderId),
            eq(schema.workOrders.workshopId, workshopId)
          )
        );

      await tx.insert(schema.workOrderEvents).values({
        id: generateId(),
        workshopId,
        workOrderId,
        fromStatus: prevStatus,
        toStatus: "awaiting_quote_approval",
        actorType: "workshop",
        eventType: "quote_sent",
        note: `Presupuesto «${input.title.trim()}» enviado al cliente.`,
        createdAt: now,
      });
    }
  });

  return {
    quoteId: finalQuoteId,
    totalCents,
    status: input.sendNow ? "sent" : "draft",
  };
}

export async function sendExistingQuote(
  db: AppDatabase,
  workshopId: string,
  workOrderId: string,
  quoteId: string
) {
  const [quote] = await db
    .select()
    .from(schema.quotes)
    .where(
      and(
        eq(schema.quotes.id, quoteId),
        eq(schema.quotes.workOrderId, workOrderId),
        eq(schema.quotes.workshopId, workshopId)
      )
    )
    .limit(1);

  if (!quote) {
    throw new AppError("Presupuesto no encontrado.", 404);
  }
  if (quote.status !== "draft") {
    throw new AppError("Este presupuesto ya fue enviado.", 409);
  }

  const [workOrder] = await db
    .select()
    .from(schema.workOrders)
    .where(
      and(
        eq(schema.workOrders.id, workOrderId),
        eq(schema.workOrders.workshopId, workshopId)
      )
    )
    .limit(1);

  if (!workOrder) {
    throw new AppError("Orden no encontrada.", 404);
  }

  const now = Date.now();
  await db.transaction(async (tx) => {
    await tx
      .update(schema.quotes)
      .set({ status: "sent", sentAt: now, updatedAt: now })
      .where(
        and(
          eq(schema.quotes.id, quoteId),
          eq(schema.quotes.workshopId, workshopId)
        )
      );

    await tx
      .update(schema.workOrders)
      .set({ status: "awaiting_quote_approval", updatedAt: now })
      .where(
        and(
          eq(schema.workOrders.id, workOrderId),
          eq(schema.workOrders.workshopId, workshopId)
        )
      );

    await tx.insert(schema.workOrderEvents).values({
      id: generateId(),
      workshopId,
      workOrderId,
      fromStatus: workOrder.status,
      toStatus: "awaiting_quote_approval",
      actorType: "workshop",
      eventType: "quote_sent",
      note: `Presupuesto «${quote.title}» enviado al cliente.`,
      createdAt: now,
    });
  });

  return { quoteId, status: "sent" as QuoteStatus, sentAt: now };
}

export async function listQuotesForWorkshop(
  db: AppDatabase,
  workshopId: string,
  statusFilter?: QuoteStatus
) {
  const conditions = [eq(schema.quotes.workshopId, workshopId)];
  if (statusFilter) {
    conditions.push(eq(schema.quotes.status, statusFilter));
  }

  const rows = await db
    .select({
      id: schema.quotes.id,
      workOrderId: schema.quotes.workOrderId,
      title: schema.quotes.title,
      notes: schema.quotes.notes,
      status: schema.quotes.status,
      totalCents: schema.quotes.totalCents,
      sentAt: schema.quotes.sentAt,
      respondedAt: schema.quotes.respondedAt,
      respondedByName: schema.quotes.respondedByName,
      responseNote: schema.quotes.responseNote,
      createdAt: schema.quotes.createdAt,
      updatedAt: schema.quotes.updatedAt,
      licensePlate: schema.vehicles.licensePlate,
      makeModel: schema.vehicles.makeModel,
      customerName: schema.customers.fullName,
      customerPhone: schema.customers.phone,
    })
    .from(schema.quotes)
    .innerJoin(
      schema.workOrders,
      eq(schema.quotes.workOrderId, schema.workOrders.id)
    )
    .innerJoin(
      schema.vehicles,
      eq(schema.workOrders.vehicleId, schema.vehicles.id)
    )
    .innerJoin(
      schema.customers,
      eq(schema.vehicles.customerId, schema.customers.id)
    )
    .where(and(...conditions))
    .orderBy(desc(schema.quotes.updatedAt));

  return Promise.all(
    rows.map(async (r) => {
      const items = await db
        .select({
          id: schema.quoteItems.id,
          description: schema.quoteItems.description,
          quantity: schema.quoteItems.quantity,
          unitPriceCents: schema.quoteItems.unitPriceCents,
          lineTotalCents: schema.quoteItems.lineTotalCents,
        })
        .from(schema.quoteItems)
        .where(
          and(
            eq(schema.quoteItems.quoteId, r.id),
            eq(schema.quoteItems.workshopId, workshopId)
          )
        )
        .orderBy(asc(schema.quoteItems.sortOrder));

      return {
        ...r,
        status: r.status as QuoteStatus,
        items,
      };
    })
  );
}

/* -------------------------------------------------------------------------- */
/* Enlaces seguros del cliente (30 días por defecto, revocables)              */
/* -------------------------------------------------------------------------- */

export async function createTrackingLink(
  db: AppDatabase,
  workshopId: string,
  workOrderId: string,
  options?: { ttlDays?: number; revokePrevious?: boolean }
) {
  const [workOrder] = await db
    .select()
    .from(schema.workOrders)
    .where(
      and(
        eq(schema.workOrders.id, workOrderId),
        eq(schema.workOrders.workshopId, workshopId)
      )
    )
    .limit(1);

  if (!workOrder) {
    throw new AppError("Orden de trabajo no encontrada.", 404);
  }

  const now = Date.now();
  const ttlDays = options?.ttlDays ?? DEFAULT_TRACKING_LINK_TTL_DAYS;
  const expiresAt = now + ttlDays * 86400 * 1000;
  const rawToken = generateOpaqueToken(32);
  const linkId = generateId();

  await db.transaction(async (tx) => {
    if (options?.revokePrevious) {
      await tx
        .update(schema.trackingLinks)
        .set({ revokedAt: now })
        .where(
          and(
            eq(schema.trackingLinks.workOrderId, workOrderId),
            eq(schema.trackingLinks.workshopId, workshopId),
            isNull(schema.trackingLinks.revokedAt)
          )
        );
    }

    await tx.insert(schema.trackingLinks).values({
      id: linkId,
      workshopId,
      workOrderId,
      tokenHash: hashToken(rawToken),
      expiresAt,
      revokedAt: null,
      lastAccessedAt: null,
      createdAt: now,
    });

    await tx.insert(schema.workOrderEvents).values({
      id: generateId(),
      workshopId,
      workOrderId,
      fromStatus: null,
      toStatus: null,
      actorType: "workshop",
      eventType: "link_created",
      note: options?.revokePrevious
        ? "Enlace anterior revocado y nuevo enlace seguro generado."
        : "Nuevo enlace seguro de seguimiento generado.",
      createdAt: now,
    });
  });

  return { id: linkId, rawToken, expiresAt };
}

export async function revokeTrackingLink(
  db: AppDatabase,
  workshopId: string,
  workOrderId: string,
  linkId: string
) {
  const now = Date.now();
  const [existing] = await db
    .select()
    .from(schema.trackingLinks)
    .where(
      and(
        eq(schema.trackingLinks.id, linkId),
        eq(schema.trackingLinks.workOrderId, workOrderId),
        eq(schema.trackingLinks.workshopId, workshopId)
      )
    )
    .limit(1);

  if (!existing) {
    throw new AppError("Enlace no encontrado.", 404);
  }

  await db.transaction(async (tx) => {
    await tx
      .update(schema.trackingLinks)
      .set({ revokedAt: now })
      .where(
        and(
          eq(schema.trackingLinks.id, linkId),
          eq(schema.trackingLinks.workshopId, workshopId)
        )
      );

    await tx.insert(schema.workOrderEvents).values({
      id: generateId(),
      workshopId,
      workOrderId,
      fromStatus: null,
      toStatus: null,
      actorType: "workshop",
      eventType: "link_revoked",
      note: "Enlace de seguimiento revocado por el taller.",
      createdAt: now,
    });
  });

  return { id: linkId, revokedAt: now };
}

export async function resolvePublicTracking(
  db: AppDatabase,
  rawToken: string,
  touchAccess = true
) {
  const tokenHash = hashToken(rawToken);
  const [link] = await db
    .select()
    .from(schema.trackingLinks)
    .where(eq(schema.trackingLinks.tokenHash, tokenHash))
    .limit(1);

  if (!link) {
    return { state: "not_found" as const };
  }
  if (link.revokedAt) {
    return { state: "revoked" as const };
  }
  if (link.expiresAt <= Date.now()) {
    return { state: "expired" as const };
  }

  if (touchAccess) {
    await db
      .update(schema.trackingLinks)
      .set({ lastAccessedAt: Date.now() })
      .where(eq(schema.trackingLinks.id, link.id));
  }

  const [order] = await db
    .select({
      id: schema.workOrders.id,
      status: schema.workOrders.status,
      summary: schema.workOrders.summary,
      publicNote: schema.workOrders.publicNote,
      createdAt: schema.workOrders.createdAt,
      updatedAt: schema.workOrders.updatedAt,
      licensePlate: schema.vehicles.licensePlate,
      makeModel: schema.vehicles.makeModel,
      workshopName: schema.workshops.name,
      workshopPhone: schema.workshops.phone,
      workshopSlug: schema.workshops.slug,
      workshopIsDemo: schema.workshops.isDemo,
    })
    .from(schema.workOrders)
    .innerJoin(
      schema.vehicles,
      eq(schema.workOrders.vehicleId, schema.vehicles.id)
    )
    .innerJoin(
      schema.workshops,
      eq(schema.workOrders.workshopId, schema.workshops.id)
    )
    .where(
      and(
        eq(schema.workOrders.id, link.workOrderId),
        eq(schema.workOrders.workshopId, link.workshopId)
      )
    )
    .limit(1);

  if (!order) {
    return { state: "not_found" as const };
  }

  const allEvents = await db
    .select({
      id: schema.workOrderEvents.id,
      fromStatus: schema.workOrderEvents.fromStatus,
      toStatus: schema.workOrderEvents.toStatus,
      actorType: schema.workOrderEvents.actorType,
      eventType: schema.workOrderEvents.eventType,
      note: schema.workOrderEvents.note,
      createdAt: schema.workOrderEvents.createdAt,
    })
    .from(schema.workOrderEvents)
    .where(
      and(
        eq(schema.workOrderEvents.workOrderId, link.workOrderId),
        eq(schema.workOrderEvents.workshopId, link.workshopId)
      )
    )
    .orderBy(desc(schema.workOrderEvents.createdAt));

  const events = allEvents.filter(
    (ev) => ev.eventType !== "link_created" && ev.eventType !== "link_revoked"
  );

  // Solo mostramos al cliente presupuestos enviados o ya respondidos (nunca borradores internos)
  const rawVisibleQuotes = await db
    .select()
    .from(schema.quotes)
    .where(
      and(
        eq(schema.quotes.workOrderId, link.workOrderId),
        eq(schema.quotes.workshopId, link.workshopId),
        or(
          eq(schema.quotes.status, "sent"),
          eq(schema.quotes.status, "approved"),
          eq(schema.quotes.status, "rejected")
        )
      )
    )
    .orderBy(desc(schema.quotes.updatedAt));

  const visibleQuotes = await Promise.all(
    rawVisibleQuotes.map(async (q) => {
      const items = await db
        .select({
          id: schema.quoteItems.id,
          description: schema.quoteItems.description,
          quantity: schema.quoteItems.quantity,
          unitPriceCents: schema.quoteItems.unitPriceCents,
          lineTotalCents: schema.quoteItems.lineTotalCents,
        })
        .from(schema.quoteItems)
        .where(
          and(
            eq(schema.quoteItems.quoteId, q.id),
            eq(schema.quoteItems.workshopId, link.workshopId)
          )
        )
        .orderBy(asc(schema.quoteItems.sortOrder));
      return {
        id: q.id,
        title: q.title,
        notes: q.notes,
        status: q.status as QuoteStatus,
        totalCents: q.totalCents,
        sentAt: q.sentAt,
        respondedAt: q.respondedAt,
        respondedByName: q.respondedByName,
        responseNote: q.responseNote,
        items,
      };
    })
  );

  return {
    state: "valid" as const,
    linkExpiresAt: link.expiresAt,
    order: {
      ...order,
      status: order.status as WorkOrderStatus,
      workshopIsDemo: Boolean(order.workshopIsDemo),
    },
    events,
    quotes: visibleQuotes,
  };
}

export async function respondToQuoteByToken(
  db: AppDatabase,
  rawToken: string,
  quoteId: string,
  input: {
    decision: "approved" | "rejected";
    respondedByName: string;
    responseNote?: string;
  }
) {
  const tokenHash = hashToken(rawToken);
  const [link] = await db
    .select()
    .from(schema.trackingLinks)
    .where(eq(schema.trackingLinks.tokenHash, tokenHash))
    .limit(1);

  if (!link) {
    throw new AppError("Enlace no válido.", 404, "LINK_INVALID");
  }
  if (link.revokedAt) {
    throw new AppError(
      "Este enlace ha sido revocado por el taller.",
      410,
      "LINK_REVOKED"
    );
  }
  if (link.expiresAt <= Date.now()) {
    throw new AppError("Este enlace ha caducado.", 410, "LINK_EXPIRED");
  }

  const [quote] = await db
    .select()
    .from(schema.quotes)
    .where(
      and(
        eq(schema.quotes.id, quoteId),
        eq(schema.quotes.workOrderId, link.workOrderId),
        eq(schema.quotes.workshopId, link.workshopId)
      )
    )
    .limit(1);

  if (!quote) {
    throw new AppError("Presupuesto no encontrado.", 404);
  }
  if (quote.status !== "sent") {
    throw new AppError(
      "Este presupuesto ya ha sido respondido o todavía no está enviado.",
      409
    );
  }

  const [workOrder] = await db
    .select()
    .from(schema.workOrders)
    .where(
      and(
        eq(schema.workOrders.id, link.workOrderId),
        eq(schema.workOrders.workshopId, link.workshopId)
      )
    )
    .limit(1);

  if (!workOrder) {
    throw new AppError("Orden no encontrada.", 404);
  }

  const now = Date.now();
  const cleanName = input.respondedByName.trim();
  const cleanNote = input.responseNote?.trim() || null;

  await db.transaction(async (tx) => {
    await tx
      .update(schema.quotes)
      .set({
        status: input.decision,
        respondedAt: now,
        respondedByName: cleanName,
        responseNote: cleanNote,
        updatedAt: now,
      })
      .where(
        and(
          eq(schema.quotes.id, quoteId),
          eq(schema.quotes.workshopId, link.workshopId)
        )
      );

    await tx.insert(schema.workOrderEvents).values({
      id: generateId(),
      workshopId: link.workshopId,
      workOrderId: link.workOrderId,
      fromStatus: workOrder.status,
      toStatus: workOrder.status,
      actorType: "customer",
      eventType:
        input.decision === "approved" ? "quote_approved" : "quote_rejected",
      note:
        input.decision === "approved"
          ? `Presupuesto aprobado por ${cleanName}.${cleanNote ? ` Nota: ${cleanNote}` : ""}`
          : `Presupuesto rechazado por ${cleanName}.${cleanNote ? ` Motivo: ${cleanNote}` : ""}`,
      createdAt: now,
    });
  });

  return {
    quoteId,
    status: input.decision,
    respondedAt: now,
    respondedByName: cleanName,
  };
}

/* -------------------------------------------------------------------------- */
/* Clientes y borrado/anonimización RGPD                                      */
/* -------------------------------------------------------------------------- */

export async function listCustomers(
  db: AppDatabase,
  workshopId: string,
  searchQuery?: string
) {
  const q = searchQuery?.trim();
  const rows = await db
    .select()
    .from(schema.customers)
    .where(
      q
        ? and(
            eq(schema.customers.workshopId, workshopId),
            or(
              ilike(schema.customers.fullName, `%${q}%`),
              ilike(schema.customers.phone, `%${q}%`),
              ilike(schema.customers.email, `%${q}%`)
            )
          )
        : eq(schema.customers.workshopId, workshopId)
    )
    .orderBy(desc(schema.customers.updatedAt));

  return Promise.all(
    rows.map(async (c) => {
      const customerVehicles = await db
        .select({
          id: schema.vehicles.id,
          licensePlate: schema.vehicles.licensePlate,
          makeModel: schema.vehicles.makeModel,
          year: schema.vehicles.year,
        })
        .from(schema.vehicles)
        .where(
          and(
            eq(schema.vehicles.customerId, c.id),
            eq(schema.vehicles.workshopId, workshopId)
          )
        );

      return {
        ...c,
        vehicles: customerVehicles,
      };
    })
  );
}

/**
 * Borrado/anonimización RGPD de los datos personales de un cliente:
 * - Sustituye nombre, teléfono y email por marcadores anonimizados.
 * - Revoca inmediatamente todos los enlaces de seguimiento activos de sus coches.
 * - Registra el evento en sus órdenes para mantener trazabilidad técnica sin datos personales.
 */
export async function anonymizeCustomerData(
  db: AppDatabase,
  workshopId: string,
  customerId: string
) {
  const [customer] = await db
    .select()
    .from(schema.customers)
    .where(
      and(
        eq(schema.customers.id, customerId),
        eq(schema.customers.workshopId, workshopId)
      )
    )
    .limit(1);

  if (!customer) {
    throw new AppError("Cliente no encontrado.", 404);
  }
  if (customer.anonymizedAt) {
    throw new AppError("Los datos de este cliente ya fueron eliminados.", 409);
  }

  const now = Date.now();
  let revokedLinksCount = 0;

  await db.transaction(async (tx) => {
    await tx
      .update(schema.customers)
      .set({
        fullName: "Cliente eliminado (RGPD)",
        phone: "ELIMINADO",
        email: null,
        anonymizedAt: now,
        updatedAt: now,
      })
      .where(
        and(
          eq(schema.customers.id, customerId),
          eq(schema.customers.workshopId, workshopId)
        )
      );

    const customerVehicles = await tx
      .select({ id: schema.vehicles.id })
      .from(schema.vehicles)
      .where(
        and(
          eq(schema.vehicles.customerId, customerId),
          eq(schema.vehicles.workshopId, workshopId)
        )
      );

    for (const v of customerVehicles) {
      const orders = await tx
        .select({ id: schema.workOrders.id })
        .from(schema.workOrders)
        .where(
          and(
            eq(schema.workOrders.vehicleId, v.id),
            eq(schema.workOrders.workshopId, workshopId)
          )
        );

      for (const order of orders) {
        const revoked = await tx
          .update(schema.trackingLinks)
          .set({ revokedAt: now })
          .where(
            and(
              eq(schema.trackingLinks.workOrderId, order.id),
              eq(schema.trackingLinks.workshopId, workshopId),
              isNull(schema.trackingLinks.revokedAt)
            )
          )
          .returning({ id: schema.trackingLinks.id });
        revokedLinksCount += revoked.length;

        await tx.insert(schema.workOrderEvents).values({
          id: generateId(),
          workshopId,
          workOrderId: order.id,
          fromStatus: null,
          toStatus: null,
          actorType: "workshop",
          eventType: "rgpd_erasure",
          note: "Datos personales del cliente anonimizados (RGPD) y enlaces revocados.",
          createdAt: now,
        });
      }
    }
  });

  return { customerId, anonymizedAt: now, revokedLinksCount };
}
