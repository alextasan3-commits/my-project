import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import { eq } from "drizzle-orm";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import {
  initializeSchema,
  resolveSslOption,
  schema,
  type AppDatabase,
} from "@/db";
import {
  anonymizeCustomerData,
  AppError,
  authenticateUser,
  createAppointment,
  createTrackingLink,
  createWorkOrder,
  getWorkOrderDetail,
  listAppointments,
  listCustomers,
  listQuotesForWorkshop,
  listWorkOrders,
  performAppointmentAction,
  registerWorkshop,
  resolvePublicTracking,
  respondToQuoteByToken,
  revokeTrackingLink,
  saveQuoteForWorkOrder,
  searchVehiclesAndCustomers,
  sendExistingQuote,
  updateWorkOrderStatus,
} from "@/lib/services";
import {
  createSessionRecord,
  deleteSessionByRawToken,
  resolveSessionByRawToken,
} from "@/lib/auth";
import { WORK_ORDER_STATUSES } from "@/lib/constants";
import { hashToken } from "@/lib/crypto";

describe("Kavanio Fase 1 — Pruebas reales sobre PostgreSQL (PGlite)", () => {
  let pgClient: PGlite;
  let db: AppDatabase;

  let workshopA: Awaited<ReturnType<typeof registerWorkshop>>;
  let workshopB: Awaited<ReturnType<typeof registerWorkshop>>;

  before(async () => {
    pgClient = new PGlite();
    await initializeSchema(pgClient);
    // PGlite y node-postgres comparten la interfaz PgDatabase en tiempo de ejecución.
    db = drizzle(pgClient, { schema }) as unknown as AppDatabase;
  });

  after(async () => {
    await pgClient.close();
  });

  it("1. El esquema PostgreSQL contiene exactamente las 11 tablas aprobadas", async () => {
    const result = await pgClient.query<{ tablename: string }>(
      "SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename"
    );

    assert.deepEqual(
      result.rows.map((r) => r.tablename),
      [
        "appointments",
        "customers",
        "quote_items",
        "quotes",
        "sessions",
        "tracking_links",
        "users",
        "vehicles",
        "work_order_events",
        "work_orders",
        "workshops",
      ]
    );

    // Verificar idempotencia: volver a ejecutar initializeSchema no falla
    await initializeSchema(pgClient);
  });

  it("2. Detección automática de SSL para Render interno y externo", () => {
    assert.equal(
      resolveSslOption("postgresql://kavanio:pass@dpg-abc123-a/kavanio"),
      false
    );
    assert.equal(
      resolveSslOption("postgresql://kavanio:pass@localhost:5432/kavanio"),
      false
    );
    assert.deepEqual(
      resolveSslOption(
        "postgresql://kavanio:pass@dpg-abc123-a.frankfurt-postgres.render.com/kavanio"
      ),
      { rejectUnauthorized: false }
    );
    assert.deepEqual(
      resolveSslOption(
        "postgresql://kavanio:pass@dpg-abc123-a/kavanio?sslmode=require"
      ),
      { rejectUnauthorized: false }
    );
  });

  it("3. Registro, login, sesiones seguras con hash y cierre de sesión", async () => {
    workshopA = await registerWorkshop(db, {
      workshopName: "Taller Alfa",
      ownerName: "Ana Alfa",
      email: "alfa@example.test",
      password: "PasswordAlfa2026!",
      phone: "611111111",
    });

    workshopB = await registerWorkshop(db, {
      workshopName: "Taller Beta",
      ownerName: "Bruno Beta",
      email: "beta@example.test",
      password: "PasswordBeta2026!",
      phone: "622222222",
    });

    assert.notEqual(workshopA.workshopId, workshopB.workshopId);

    // Email duplicado rechazado
    await assert.rejects(
      () =>
        registerWorkshop(db, {
          workshopName: "Otro",
          ownerName: "Otro",
          email: "alfa@example.test",
          password: "AnotherPassword123!",
        }),
      (err: unknown) => err instanceof AppError && err.status === 409
    );

    // Contraseña errónea rechazada
    await assert.rejects(
      () => authenticateUser(db, "alfa@example.test", "Incorrecta"),
      (err: unknown) => err instanceof AppError && err.status === 401
    );

    // Login correcto + contraseña nunca guardada en texto plano
    const userA = await authenticateUser(
      db,
      "alfa@example.test",
      "PasswordAlfa2026!"
    );
    const [dbUserA] = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.id, userA.id))
      .limit(1);
    assert.ok(dbUserA.passwordHash.startsWith("scrypt$"));
    assert.ok(!dbUserA.passwordHash.includes("PasswordAlfa2026!"));

    // Sesión en servidor guarda hash SHA-256, nunca token plano
    const { rawToken } = await createSessionRecord(db, userA.id);
    const [dbSession] = await db
      .select()
      .from(schema.sessions)
      .where(eq(schema.sessions.tokenHash, hashToken(rawToken)))
      .limit(1);
    assert.ok(dbSession);
    assert.notEqual(dbSession.tokenHash, rawToken);

    const resolved = await resolveSessionByRawToken(db, rawToken);
    assert.equal(resolved?.workshopId, workshopA.workshopId);

    // Logout revoca la sesión en servidor
    await deleteSessionByRawToken(db, rawToken);
    assert.equal(await resolveSessionByRawToken(db, rawToken), null);
  });

  it("4. Citas manuales, solicitudes públicas, aceptar, rechazar con motivo, reprogramar, cancelar y pasar a taller", async () => {
    const manual = await createAppointment(db, workshopA.workshopId, {
      customerName: "María López",
      customerPhone: "600100200",
      licensePlate: "1234ABC",
      makeModel: "Seat Ibiza",
      scheduledFor: "2027-01-10T09:00",
      reason: "Cambio de aceite",
      source: "manual",
    });
    assert.equal(manual.status, "accepted");

    const pubAccept = await createAppointment(db, workshopA.workshopId, {
      customerName: "Pedro Gómez",
      customerPhone: "600100201",
      licensePlate: "2345BCD",
      makeModel: "Ford Focus",
      scheduledFor: "2027-01-11T11:00",
      reason: "Ruido al frenar",
      source: "public_request",
      privacyAccepted: true,
    });
    assert.equal(pubAccept.status, "pending");

    const pubReject = await createAppointment(db, workshopA.workshopId, {
      customerName: "Luis Sánchez",
      customerPhone: "600100202",
      licensePlate: "3456CDE",
      makeModel: "Opel Corsa",
      scheduledFor: "2027-01-12T10:00",
      reason: "Carga aire acondicionado",
      source: "public_request",
      privacyAccepted: true,
    });

    const accepted = await performAppointmentAction(
      db,
      workshopA.workshopId,
      pubAccept.appointmentId,
      { action: "accept" }
    );
    assert.equal(accepted.status, "accepted");

    const rescheduled = await performAppointmentAction(
      db,
      workshopA.workshopId,
      pubAccept.appointmentId,
      { action: "reschedule", scheduledFor: "2027-01-13T16:30" }
    );
    assert.equal(rescheduled.scheduledFor, "2027-01-13T16:30");

    const rejected = await performAppointmentAction(
      db,
      workshopA.workshopId,
      pubReject.appointmentId,
      { action: "reject", reason: "Agenda completa ese día" }
    );
    assert.equal(rejected.status, "rejected");
    assert.equal(rejected.rejectionReason, "Agenda completa ese día");

    const cancelled = await performAppointmentAction(
      db,
      workshopA.workshopId,
      manual.appointmentId,
      { action: "cancel" }
    );
    assert.equal(cancelled.status, "cancelled");

    const converted = await performAppointmentAction(
      db,
      workshopA.workshopId,
      pubAccept.appointmentId,
      { action: "convert_to_work_order" }
    );
    assert.equal(converted.status, "completed");
    assert.ok(converted.workOrderId);
    assert.ok(converted.trackingToken);
  });

  it("5. Alta rápida de coche habitual (búsqueda insensible a mayúsculas) y cambio por los 7 estados exactos", async () => {
    const hits = await searchVehiclesAndCustomers(
      db,
      workshopA.workshopId,
      "1234abc"
    );
    assert.equal(hits.length, 1);
    assert.equal(hits[0].customerName, "María López");

    const hitsByName = await searchVehiclesAndCustomers(
      db,
      workshopA.workshopId,
      "maría"
    );
    assert.equal(hitsByName.length, 1);

    const car = await createWorkOrder(db, workshopA.workshopId, {
      customerName: hits[0].customerName,
      customerPhone: hits[0].customerPhone,
      licensePlate: hits[0].licensePlate,
      makeModel: hits[0].makeModel,
      summary: "Revisión completa",
      createTrackingLink: true,
    });

    const allVehicles = await db
      .select()
      .from(schema.vehicles)
      .where(eq(schema.vehicles.workshopId, workshopA.workshopId));
    const vehicleCount = allVehicles.filter(
      (v) => v.licensePlate === "1234ABC"
    );
    assert.equal(vehicleCount.length, 1);

    for (const st of WORK_ORDER_STATUSES) {
      await updateWorkOrderStatus(db, workshopA.workshopId, car.workOrderId, {
        status: st,
        publicNote: `Nota estado ${st}`,
      });
    }

    const detail = await getWorkOrderDetail(
      db,
      workshopA.workshopId,
      car.workOrderId
    );
    assert.equal(detail.status, "ready_for_pickup");
    assert.equal(detail.publicNote, "Nota estado ready_for_pickup");
    assert.ok(detail.events.length >= WORK_ORDER_STATUSES.length);
  });

  it("6. Aislamiento estricto: Taller B NO puede ver ni modificar datos del Taller A", async () => {
    const aOrders = await listWorkOrders(db, workshopA.workshopId);
    const aAppts = await listAppointments(db, workshopA.workshopId);
    const aCustomers = await listCustomers(db, workshopA.workshopId);
    assert.ok(aOrders.length >= 1);
    assert.ok(aAppts.length >= 1);
    assert.ok(aCustomers.length >= 1);

    assert.equal((await listWorkOrders(db, workshopB.workshopId)).length, 0);
    assert.equal((await listAppointments(db, workshopB.workshopId)).length, 0);
    assert.equal((await listCustomers(db, workshopB.workshopId)).length, 0);

    const targetOrderId = aOrders[0].id;
    const targetApptId = aAppts[0].id;
    const targetCustomerId = aCustomers[0].id;
    const targetLinkId = (
      await getWorkOrderDetail(db, workshopA.workshopId, targetOrderId)
    ).links[0].id;

    await assert.rejects(
      () => getWorkOrderDetail(db, workshopB.workshopId, targetOrderId),
      (err: unknown) => err instanceof AppError && err.status === 404
    );
    await assert.rejects(
      () =>
        updateWorkOrderStatus(db, workshopB.workshopId, targetOrderId, {
          status: "ready_for_pickup",
        }),
      (err: unknown) => err instanceof AppError && err.status === 404
    );
    await assert.rejects(
      () =>
        performAppointmentAction(db, workshopB.workshopId, targetApptId, {
          action: "cancel",
        }),
      (err: unknown) => err instanceof AppError && err.status === 404
    );
    await assert.rejects(
      () =>
        saveQuoteForWorkOrder(db, workshopB.workshopId, targetOrderId, {
          title: "Intrusión",
          items: [{ description: "Falso", quantity: 1, unitPriceEuros: 10 }],
          sendNow: true,
        }),
      (err: unknown) => err instanceof AppError && err.status === 404
    );
    await assert.rejects(
      () =>
        revokeTrackingLink(
          db,
          workshopB.workshopId,
          targetOrderId,
          targetLinkId
        ),
      (err: unknown) => err instanceof AppError && err.status === 404
    );
    await assert.rejects(
      () => anonymizeCustomerData(db, workshopB.workshopId, targetCustomerId),
      (err: unknown) => err instanceof AppError && err.status === 404
    );

    const carB = await createWorkOrder(db, workshopB.workshopId, {
      customerName: "Cliente Taller B",
      customerPhone: "699000111",
      licensePlate: "1234ABC",
      makeModel: "Toyota Corolla",
      summary: "Alineación",
    });
    assert.ok(carB.workOrderId);
    assert.equal((await listWorkOrders(db, workshopB.workshopId)).length, 1);
  });

  it("7. Presupuesto calculado en servidor, borrador oculto, aprobar y rechazar con fecha y hora", async () => {
    const car = await createWorkOrder(db, workshopA.workshopId, {
      customerName: "Elena Torres",
      customerPhone: "655444333",
      licensePlate: "9876XYZ",
      makeModel: "Hyundai i30",
      summary: "Embrague",
      createTrackingLink: true,
    });
    assert.ok(car.trackingToken);

    const draft = await saveQuoteForWorkOrder(
      db,
      workshopA.workshopId,
      car.workOrderId,
      {
        title: "Kit embrague",
        items: [
          {
            description: "Kit embrague completo",
            quantity: 1,
            unitPriceEuros: 320.5,
          },
          { description: "Mano de obra", quantity: 4, unitPriceEuros: 55 },
        ],
        sendNow: false,
      }
    );
    assert.equal(draft.totalCents, 32050 + 4 * 5500);

    const viewBeforeSend = await resolvePublicTracking(db, car.trackingToken!);
    assert.equal(viewBeforeSend.state, "valid");
    if (viewBeforeSend.state === "valid") {
      assert.equal(viewBeforeSend.quotes.length, 0);
    }

    await sendExistingQuote(
      db,
      workshopA.workshopId,
      car.workOrderId,
      draft.quoteId
    );

    const viewAfterSend = await resolvePublicTracking(db, car.trackingToken!);
    assert.equal(viewAfterSend.state, "valid");
    if (viewAfterSend.state === "valid") {
      assert.equal(viewAfterSend.quotes.length, 1);
      assert.equal(viewAfterSend.order.status, "awaiting_quote_approval");
    }

    const approved = await respondToQuoteByToken(
      db,
      car.trackingToken!,
      draft.quoteId,
      {
        decision: "approved",
        respondedByName: "Elena Torres",
        responseNote: "Podéis empezar mañana",
      }
    );
    assert.equal(approved.status, "approved");
    assert.equal(approved.respondedByName, "Elena Torres");
    assert.ok(approved.respondedAt > 0);

    await assert.rejects(
      () =>
        respondToQuoteByToken(db, car.trackingToken!, draft.quoteId, {
          decision: "rejected",
          respondedByName: "Elena Torres",
        }),
      (err: unknown) => err instanceof AppError && err.status === 409
    );

    const quote2 = await saveQuoteForWorkOrder(
      db,
      workshopA.workshopId,
      car.workOrderId,
      {
        title: "Sustitución neumáticos",
        items: [
          {
            description: "Neumático 205/55 R16",
            quantity: 2,
            unitPriceEuros: 95,
          },
        ],
        sendNow: true,
      }
    );
    const rejected = await respondToQuoteByToken(
      db,
      car.trackingToken!,
      quote2.quoteId,
      {
        decision: "rejected",
        respondedByName: "Elena Torres",
        responseNote: "Lo haré el mes que viene",
      }
    );
    assert.equal(rejected.status, "rejected");
    assert.ok(rejected.respondedAt > 0);

    const quotesA = await listQuotesForWorkshop(db, workshopA.workshopId);
    const quotesB = await listQuotesForWorkshop(db, workshopB.workshopId);
    assert.equal(quotesA.length, 2);
    assert.equal(quotesB.length, 0);
  });

  it("8. Enlaces de cliente: caducidad por defecto de 30 días, válido, caducado y revocado", async () => {
    const car = await createWorkOrder(db, workshopA.workshopId, {
      customerName: "Raúl Vega",
      customerPhone: "644222111",
      licensePlate: "5555KKK",
      makeModel: "Audi A3",
      summary: "Diagnóstico testigo motor",
      createTrackingLink: false,
    });

    const quote = await saveQuoteForWorkOrder(
      db,
      workshopA.workshopId,
      car.workOrderId,
      {
        title: "Diagnosis electrónica",
        items: [{ description: "Diagnosis", quantity: 1, unitPriceEuros: 45 }],
        sendNow: true,
      }
    );

    const beforeCreate = Date.now();
    const link = await createTrackingLink(
      db,
      workshopA.workshopId,
      car.workOrderId
    );
    const diffDays = (link.expiresAt - beforeCreate) / (86400 * 1000);
    assert.ok(diffDays >= 29.9 && diffDays <= 30.1);

    const [dbLink] = await db
      .select()
      .from(schema.trackingLinks)
      .where(eq(schema.trackingLinks.id, link.id))
      .limit(1);
    assert.notEqual(dbLink.tokenHash, link.rawToken);
    assert.equal(dbLink.tokenHash, hashToken(link.rawToken));

    assert.equal((await resolvePublicTracking(db, link.rawToken)).state, "valid");

    await db
      .update(schema.trackingLinks)
      .set({ expiresAt: Date.now() - 1000 })
      .where(eq(schema.trackingLinks.id, link.id));
    assert.equal(
      (await resolvePublicTracking(db, link.rawToken)).state,
      "expired"
    );
    await assert.rejects(
      () =>
        respondToQuoteByToken(db, link.rawToken, quote.quoteId, {
          decision: "approved",
          respondedByName: "Raúl Vega",
        }),
      (err: unknown) =>
        err instanceof AppError &&
        err.status === 410 &&
        err.code === "LINK_EXPIRED"
    );

    const link2 = await createTrackingLink(
      db,
      workshopA.workshopId,
      car.workOrderId,
      { revokePrevious: true }
    );
    assert.equal(
      (await resolvePublicTracking(db, link2.rawToken)).state,
      "valid"
    );
    await revokeTrackingLink(
      db,
      workshopA.workshopId,
      car.workOrderId,
      link2.id
    );
    assert.equal(
      (await resolvePublicTracking(db, link2.rawToken)).state,
      "revoked"
    );
    await assert.rejects(
      () =>
        respondToQuoteByToken(db, link2.rawToken, quote.quoteId, {
          decision: "approved",
          respondedByName: "Raúl Vega",
        }),
      (err: unknown) =>
        err instanceof AppError &&
        err.status === 410 &&
        err.code === "LINK_REVOKED"
    );
  });

  it("9. RGPD: anonimización de datos personales y revocación automática de enlaces", async () => {
    const car = await createWorkOrder(db, workshopA.workshopId, {
      customerName: "Sofía RGPD",
      customerPhone: "677888999",
      customerEmail: "sofia@example.test",
      licensePlate: "7777RGP",
      makeModel: "Kia Ceed",
      summary: "Revisión general",
      createTrackingLink: true,
    });
    const detailBefore = await getWorkOrderDetail(
      db,
      workshopA.workshopId,
      car.workOrderId
    );
    assert.equal(
      (await resolvePublicTracking(db, car.trackingToken!)).state,
      "valid"
    );

    const erased = await anonymizeCustomerData(
      db,
      workshopA.workshopId,
      detailBefore.customerId
    );
    assert.equal(erased.revokedLinksCount, 1);

    assert.equal(
      (await resolvePublicTracking(db, car.trackingToken!)).state,
      "revoked"
    );

    const detailAfter = await getWorkOrderDetail(
      db,
      workshopA.workshopId,
      car.workOrderId
    );
    assert.equal(detailAfter.customerName, "Cliente eliminado (RGPD)");
    assert.equal(detailAfter.customerPhone, "ELIMINADO");
    assert.equal(detailAfter.customerEmail, null);

    await assert.rejects(
      () =>
        anonymizeCustomerData(
          db,
          workshopA.workshopId,
          detailBefore.customerId
        ),
      (err: unknown) => err instanceof AppError && err.status === 409
    );
  });

  it("10. Separación clara de datos DEMO", async () => {
    const demo = await registerWorkshop(db, {
      workshopName: "DEMO — Taller Piloto",
      ownerName: "DEMO",
      email: "demo-test@kavanio.invalid",
      password: "DemoPassword2026!",
      isDemo: true,
    });
    const [row] = await db
      .select()
      .from(schema.workshops)
      .where(eq(schema.workshops.id, demo.workshopId))
      .limit(1);
    assert.equal(row.isDemo, 1);
    assert.equal((await listWorkOrders(db, demo.workshopId)).length, 0);
  });
});
