import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { eq } from "drizzle-orm";
import { createDatabaseClient, schema, type AppDatabase } from "@/db";
import type Database from "better-sqlite3";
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

const TEST_DB_DIR = path.resolve(process.cwd(), "test-data");
const TEST_DB_PATH = path.join(TEST_DB_DIR, "phase1-integration.db");

describe("Kavanio Fase 1 — Pruebas reales sobre SQLite", () => {
  let db: AppDatabase;
  let sqlite: Database.Database;

  let workshopA: ReturnType<typeof registerWorkshop>;
  let workshopB: ReturnType<typeof registerWorkshop>;

  before(() => {
    fs.rmSync(TEST_DB_DIR, { recursive: true, force: true });
    const client = createDatabaseClient(TEST_DB_PATH);
    db = client.db;
    sqlite = client.sqlite;
  });

  after(() => {
    sqlite.close();
    fs.rmSync(TEST_DB_DIR, { recursive: true, force: true });
  });

  it("1. El esquema contiene exactamente las 11 tablas aprobadas", () => {
    const tables = sqlite
      .prepare(
        "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name"
      )
      .all() as Array<{ name: string }>;

    assert.deepEqual(
      tables.map((t) => t.name),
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
  });

  it("2. Registro, login, sesiones seguras con hash y cierre de sesión", async () => {
    workshopA = registerWorkshop(db, {
      workshopName: "Taller Alfa",
      ownerName: "Ana Alfa",
      email: "alfa@example.test",
      password: "PasswordAlfa2026!",
      phone: "611111111",
    });

    workshopB = registerWorkshop(db, {
      workshopName: "Taller Beta",
      ownerName: "Bruno Beta",
      email: "beta@example.test",
      password: "PasswordBeta2026!",
      phone: "622222222",
    });

    assert.notEqual(workshopA.workshopId, workshopB.workshopId);

    // Email duplicado rechazado
    assert.throws(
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
    assert.throws(
      () => authenticateUser(db, "alfa@example.test", "Incorrecta"),
      (err: unknown) => err instanceof AppError && err.status === 401
    );

    // Login correcto + contraseña nunca guardada en texto plano
    const userA = authenticateUser(
      db,
      "alfa@example.test",
      "PasswordAlfa2026!"
    );
    const dbUserA = db
      .select()
      .from(schema.users)
      .where(eq(schema.users.id, userA.id))
      .get()!;
    assert.ok(dbUserA.passwordHash.startsWith("scrypt$"));
    assert.ok(!dbUserA.passwordHash.includes("PasswordAlfa2026!"));

    // Sesión en servidor guarda hash SHA-256, nunca token plano
    const { rawToken } = await createSessionRecord(db, userA.id);
    const dbSession = db
      .select()
      .from(schema.sessions)
      .where(eq(schema.sessions.tokenHash, hashToken(rawToken)))
      .get();
    assert.ok(dbSession);
    assert.notEqual(dbSession.tokenHash, rawToken);

    const resolved = resolveSessionByRawToken(db, rawToken);
    assert.equal(resolved?.workshopId, workshopA.workshopId);

    // Logout revoca la sesión en servidor
    deleteSessionByRawToken(db, rawToken);
    assert.equal(resolveSessionByRawToken(db, rawToken), null);
  });

  it("3. Citas manuales, solicitudes públicas, aceptar, rechazar con motivo, reprogramar, cancelar y pasar a taller", () => {
    const manual = createAppointment(db, workshopA.workshopId, {
      customerName: "María López",
      customerPhone: "600100200",
      licensePlate: "1234ABC",
      makeModel: "Seat Ibiza",
      scheduledFor: "2027-01-10T09:00",
      reason: "Cambio de aceite",
      source: "manual",
    });
    assert.equal(manual.status, "accepted");

    const pubAccept = createAppointment(db, workshopA.workshopId, {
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

    const pubReject = createAppointment(db, workshopA.workshopId, {
      customerName: "Luis Sánchez",
      customerPhone: "600100202",
      licensePlate: "3456CDE",
      makeModel: "Opel Corsa",
      scheduledFor: "2027-01-12T10:00",
      reason: "Carga aire acondicionado",
      source: "public_request",
      privacyAccepted: true,
    });

    // Aceptar
    const accepted = performAppointmentAction(
      db,
      workshopA.workshopId,
      pubAccept.appointmentId,
      { action: "accept" }
    );
    assert.equal(accepted.status, "accepted");

    // Reprogramar
    const rescheduled = performAppointmentAction(
      db,
      workshopA.workshopId,
      pubAccept.appointmentId,
      { action: "reschedule", scheduledFor: "2027-01-13T16:30" }
    );
    assert.equal(rescheduled.scheduledFor, "2027-01-13T16:30");

    // Rechazar con motivo
    const rejected = performAppointmentAction(
      db,
      workshopA.workshopId,
      pubReject.appointmentId,
      { action: "reject", reason: "Agenda completa ese día" }
    );
    assert.equal(rejected.status, "rejected");
    assert.equal(rejected.rejectionReason, "Agenda completa ese día");

    // Cancelar cita manual
    const cancelled = performAppointmentAction(
      db,
      workshopA.workshopId,
      manual.appointmentId,
      { action: "cancel" }
    );
    assert.equal(cancelled.status, "cancelled");

    // Pasar cita aceptada a orden de trabajo en taller
    const converted = performAppointmentAction(
      db,
      workshopA.workshopId,
      pubAccept.appointmentId,
      { action: "convert_to_work_order" }
    );
    assert.equal(converted.status, "completed");
    assert.ok(converted.workOrderId);
    assert.ok(converted.trackingToken);
  });

  it("4. Alta rápida de coche habitual y cambio por los 7 estados exactos", () => {
    const hits = searchVehiclesAndCustomers(db, workshopA.workshopId, "1234abc");
    assert.equal(hits.length, 1);
    assert.equal(hits[0].customerName, "María López");

    // Reutilizamos matrícula existente sin duplicar vehículos
    const car = createWorkOrder(db, workshopA.workshopId, {
      customerName: hits[0].customerName,
      customerPhone: hits[0].customerPhone,
      licensePlate: hits[0].licensePlate,
      makeModel: hits[0].makeModel,
      summary: "Revisión completa",
      createTrackingLink: true,
    });

    const vehicleCount = db
      .select()
      .from(schema.vehicles)
      .where(eq(schema.vehicles.workshopId, workshopA.workshopId))
      .all()
      .filter((v) => v.licensePlate === "1234ABC");
    assert.equal(vehicleCount.length, 1);

    // Recorrer los 7 estados exactos
    for (const st of WORK_ORDER_STATUSES) {
      updateWorkOrderStatus(db, workshopA.workshopId, car.workOrderId, {
        status: st,
        publicNote: `Nota estado ${st}`,
      });
    }

    const detail = getWorkOrderDetail(db, workshopA.workshopId, car.workOrderId);
    assert.equal(detail.status, "ready_for_pickup");
    assert.equal(detail.publicNote, "Nota estado ready_for_pickup");
    assert.ok(detail.events.length >= WORK_ORDER_STATUSES.length);
  });

  it("5. Aislamiento estricto: Taller B NO puede ver ni modificar datos del Taller A", () => {
    const aOrders = listWorkOrders(db, workshopA.workshopId);
    const aAppts = listAppointments(db, workshopA.workshopId);
    const aCustomers = listCustomers(db, workshopA.workshopId);
    assert.ok(aOrders.length >= 1);
    assert.ok(aAppts.length >= 1);
    assert.ok(aCustomers.length >= 1);

    // Taller B ve sus listas vacías
    assert.equal(listWorkOrders(db, workshopB.workshopId).length, 0);
    assert.equal(listAppointments(db, workshopB.workshopId).length, 0);
    assert.equal(listCustomers(db, workshopB.workshopId).length, 0);

    const targetOrderId = aOrders[0].id;
    const targetApptId = aAppts[0].id;
    const targetCustomerId = aCustomers[0].id;
    const targetLinkId = getWorkOrderDetail(
      db,
      workshopA.workshopId,
      targetOrderId
    ).links[0].id;

    // Intentos cruzados deben devolver 404
    assert.throws(
      () => getWorkOrderDetail(db, workshopB.workshopId, targetOrderId),
      (err: unknown) => err instanceof AppError && err.status === 404
    );
    assert.throws(
      () =>
        updateWorkOrderStatus(db, workshopB.workshopId, targetOrderId, {
          status: "ready_for_pickup",
        }),
      (err: unknown) => err instanceof AppError && err.status === 404
    );
    assert.throws(
      () =>
        performAppointmentAction(db, workshopB.workshopId, targetApptId, {
          action: "cancel",
        }),
      (err: unknown) => err instanceof AppError && err.status === 404
    );
    assert.throws(
      () =>
        saveQuoteForWorkOrder(db, workshopB.workshopId, targetOrderId, {
          title: "Intrusión",
          items: [{ description: "Falso", quantity: 1, unitPriceEuros: 10 }],
          sendNow: true,
        }),
      (err: unknown) => err instanceof AppError && err.status === 404
    );
    assert.throws(
      () =>
        revokeTrackingLink(
          db,
          workshopB.workshopId,
          targetOrderId,
          targetLinkId
        ),
      (err: unknown) => err instanceof AppError && err.status === 404
    );
    assert.throws(
      () => anonymizeCustomerData(db, workshopB.workshopId, targetCustomerId),
      (err: unknown) => err instanceof AppError && err.status === 404
    );

    // La misma matrícula puede existir independientemente en ambos talleres
    const carB = createWorkOrder(db, workshopB.workshopId, {
      customerName: "Cliente Taller B",
      customerPhone: "699000111",
      licensePlate: "1234ABC",
      makeModel: "Toyota Corolla",
      summary: "Alineación",
    });
    assert.ok(carB.workOrderId);
    assert.equal(listWorkOrders(db, workshopB.workshopId).length, 1);
  });

  it("6. Presupuesto calculado en servidor, borrador oculto, aprobar y rechazar con fecha y hora", () => {
    const car = createWorkOrder(db, workshopA.workshopId, {
      customerName: "Elena Torres",
      customerPhone: "655444333",
      licensePlate: "9876XYZ",
      makeModel: "Hyundai i30",
      summary: "Embrague",
      createTrackingLink: true,
    });
    assert.ok(car.trackingToken);

    // Borrador NO visible para el cliente
    const draft = saveQuoteForWorkOrder(db, workshopA.workshopId, car.workOrderId, {
      title: "Kit embrague",
      items: [
        { description: "Kit embrague completo", quantity: 1, unitPriceEuros: 320.5 },
        { description: "Mano de obra", quantity: 4, unitPriceEuros: 55 },
      ],
      sendNow: false,
    });
    assert.equal(draft.totalCents, 32050 + 4 * 5500);

    const viewBeforeSend = resolvePublicTracking(db, car.trackingToken!);
    assert.equal(viewBeforeSend.state, "valid");
    if (viewBeforeSend.state === "valid") {
      assert.equal(viewBeforeSend.quotes.length, 0);
    }

    // Enviar borrador
    sendExistingQuote(db, workshopA.workshopId, car.workOrderId, draft.quoteId);

    const viewAfterSend = resolvePublicTracking(db, car.trackingToken!);
    assert.equal(viewAfterSend.state, "valid");
    if (viewAfterSend.state === "valid") {
      assert.equal(viewAfterSend.quotes.length, 1);
      assert.equal(viewAfterSend.order.status, "awaiting_quote_approval");
    }

    // Cliente APRUEBA presupuesto con nombre y fecha/hora registrada
    const approved = respondToQuoteByToken(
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

    // No se permite responder dos veces al mismo presupuesto
    assert.throws(
      () =>
        respondToQuoteByToken(db, car.trackingToken!, draft.quoteId, {
          decision: "rejected",
          respondedByName: "Elena Torres",
        }),
      (err: unknown) => err instanceof AppError && err.status === 409
    );

    // Segundo presupuesto: cliente RECHAZA con fecha/hora y motivo
    const quote2 = saveQuoteForWorkOrder(
      db,
      workshopA.workshopId,
      car.workOrderId,
      {
        title: "Sustitución neumáticos",
        items: [{ description: "Neumático 205/55 R16", quantity: 2, unitPriceEuros: 95 }],
        sendNow: true,
      }
    );
    const rejected = respondToQuoteByToken(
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

    // Aislamiento de la lista global de presupuestos por taller
    const quotesA = listQuotesForWorkshop(db, workshopA.workshopId);
    const quotesB = listQuotesForWorkshop(db, workshopB.workshopId);
    assert.equal(quotesA.length, 2);
    assert.equal(quotesB.length, 0);
  });

  it("7. Enlaces de cliente: caducidad por defecto de 30 días, enlace válido, caducado y revocado", () => {
    const car = createWorkOrder(db, workshopA.workshopId, {
      customerName: "Raúl Vega",
      customerPhone: "644222111",
      licensePlate: "5555KKK",
      makeModel: "Audi A3",
      summary: "Diagnóstico testigo motor",
      createTrackingLink: false,
    });

    const quote = saveQuoteForWorkOrder(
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
    const link = createTrackingLink(db, workshopA.workshopId, car.workOrderId);
    const diffDays = (link.expiresAt - beforeCreate) / (86400 * 1000);
    assert.ok(diffDays >= 29.9 && diffDays <= 30.1);

    // En la BD solo existe el hash, nunca el token en texto plano
    const dbLink = db
      .select()
      .from(schema.trackingLinks)
      .where(eq(schema.trackingLinks.id, link.id))
      .get()!;
    assert.notEqual(dbLink.tokenHash, link.rawToken);
    assert.equal(dbLink.tokenHash, hashToken(link.rawToken));

    // Enlace válido
    assert.equal(resolvePublicTracking(db, link.rawToken).state, "valid");

    // Simular caducidad modificando expiresAt al pasado
    db.update(schema.trackingLinks)
      .set({ expiresAt: Date.now() - 1000 })
      .where(eq(schema.trackingLinks.id, link.id))
      .run();
    assert.equal(resolvePublicTracking(db, link.rawToken).state, "expired");
    assert.throws(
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

    // Regenerar con revocación previa y probar revocación manual
    const link2 = createTrackingLink(db, workshopA.workshopId, car.workOrderId, {
      revokePrevious: true,
    });
    assert.equal(resolvePublicTracking(db, link2.rawToken).state, "valid");
    revokeTrackingLink(db, workshopA.workshopId, car.workOrderId, link2.id);
    assert.equal(resolvePublicTracking(db, link2.rawToken).state, "revoked");
    assert.throws(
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

  it("8. RGPD: anonimización de datos personales y revocación automática de enlaces", () => {
    const car = createWorkOrder(db, workshopA.workshopId, {
      customerName: "Sofía RGPD",
      customerPhone: "677888999",
      customerEmail: "sofia@example.test",
      licensePlate: "7777RGP",
      makeModel: "Kia Ceed",
      summary: "Revisión general",
      createTrackingLink: true,
    });
    const detailBefore = getWorkOrderDetail(
      db,
      workshopA.workshopId,
      car.workOrderId
    );
    assert.equal(
      resolvePublicTracking(db, car.trackingToken!).state,
      "valid"
    );

    const erased = anonymizeCustomerData(
      db,
      workshopA.workshopId,
      detailBefore.customerId
    );
    assert.equal(erased.revokedLinksCount, 1);

    // Enlace revocado automáticamente tras el borrado RGPD
    assert.equal(
      resolvePublicTracking(db, car.trackingToken!).state,
      "revoked"
    );

    const detailAfter = getWorkOrderDetail(
      db,
      workshopA.workshopId,
      car.workOrderId
    );
    assert.equal(detailAfter.customerName, "Cliente eliminado (RGPD)");
    assert.equal(detailAfter.customerPhone, "ELIMINADO");
    assert.equal(detailAfter.customerEmail, null);

    // Segundo intento devuelve 409
    assert.throws(
      () =>
        anonymizeCustomerData(
          db,
          workshopA.workshopId,
          detailBefore.customerId
        ),
      (err: unknown) => err instanceof AppError && err.status === 409
    );
  });

  it("9. Separación clara de datos DEMO", () => {
    const demo = registerWorkshop(db, {
      workshopName: "DEMO — Taller Piloto",
      ownerName: "DEMO",
      email: "demo-test@kavanio.invalid",
      password: "DemoPassword2026!",
      isDemo: true,
    });
    const row = db
      .select()
      .from(schema.workshops)
      .where(eq(schema.workshops.id, demo.workshopId))
      .get()!;
    assert.equal(row.isDemo, 1);
    assert.equal(listWorkOrders(db, demo.workshopId).length, 0);
  });
});
