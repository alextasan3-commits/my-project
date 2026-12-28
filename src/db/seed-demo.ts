import { eq } from "drizzle-orm";
import crypto from "node:crypto";
import { closeDatabase, getDb, schema } from "./index";
import {
  createAppointment,
  createWorkOrder,
  registerWorkshop,
  saveQuoteForWorkOrder,
  updateWorkOrderStatus,
} from "@/lib/services";

/**
 * Script OPCIONAL y SEPARADO para cargar únicamente un taller de ejemplo DEMO.
 * Nunca se ejecuta automáticamente al arrancar la aplicación y queda marcado
 * con `is_demo = 1` y prefijo `DEMO —` para no mezclarse nunca con datos reales.
 *
 * Uso:
 *   npm run seed:demo
 *   DEMO_PASSWORD=tu-clave-temporal npm run seed:demo
 */

const DEMO_EMAIL = "demo@kavanio.invalid";
const DEMO_PASSWORD =
  process.env.DEMO_PASSWORD ?? crypto.randomBytes(9).toString("base64url");

async function main() {
  const db = await getDb();

  try {
    const [existingUser] = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.email, DEMO_EMAIL))
      .limit(1);

    if (existingUser) {
      console.log(
        `El taller DEMO (${DEMO_EMAIL}) ya existe en PostgreSQL. No se ha duplicado ningún dato.`
      );
      return;
    }

    const created = await registerWorkshop(db, {
      workshopName: "DEMO — Taller Ejemplo Kavanio",
      ownerName: "DEMO Responsable",
      email: DEMO_EMAIL,
      password: DEMO_PASSWORD,
      phone: "900 000 000",
      isDemo: true,
    });

    // 1) Coche en espera de aprobación de presupuesto con enlace listo para probar
    const car1 = await createWorkOrder(db, created.workshopId, {
      customerName: "DEMO Cliente Uno",
      customerPhone: "600 000 001",
      licensePlate: "0001DEM",
      makeModel: "DEMO Seat León",
      year: 2020,
      summary: "Revisión de frenos y ruido delantero",
      publicNote: "DEMO: pendiente de confirmar el presupuesto adjunto.",
      createTrackingLink: true,
    });

    await saveQuoteForWorkOrder(db, created.workshopId, car1.workOrderId, {
      title: "DEMO — Sustitución pastillas delanteras",
      notes: "Importes de ejemplo IVA incluido.",
      items: [
        {
          description: "Juego pastillas freno delanteras",
          quantity: 1,
          unitPriceEuros: 68,
        },
        { description: "Mano de obra (1 h)", quantity: 1, unitPriceEuros: 55 },
      ],
      sendNow: true,
    });

    // 2) Coche en reparación
    const car2 = await createWorkOrder(db, created.workshopId, {
      customerName: "DEMO Cliente Dos",
      customerPhone: "600 000 002",
      licensePlate: "0002DEM",
      makeModel: "DEMO Peugeot 208",
      year: 2019,
      summary: "Mantenimiento anual y cambio de filtros",
      createTrackingLink: true,
    });
    await updateWorkOrderStatus(db, created.workshopId, car2.workOrderId, {
      status: "in_repair",
      publicNote: "DEMO: cambiando aceite y filtro de aire.",
    });

    // 3) Coche listo para recoger
    const car3 = await createWorkOrder(db, created.workshopId, {
      customerName: "DEMO Cliente Tres",
      customerPhone: "600 000 003",
      licensePlate: "0003DEM",
      makeModel: "DEMO Volkswagen Golf",
      year: 2021,
      summary: "Cambio de batería",
      createTrackingLink: true,
    });
    await updateWorkOrderStatus(db, created.workshopId, car3.workOrderId, {
      status: "ready_for_pickup",
      publicNote: "DEMO: batería sustituida y comprobación eléctrica correcta.",
    });

    // 4) Solicitud pública pendiente de revisión
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const pad = (n: number) => String(n).padStart(2, "0");
    const tomorrowSlot = `${tomorrow.getFullYear()}-${pad(
      tomorrow.getMonth() + 1
    )}-${pad(tomorrow.getDate())}T10:30`;

    await createAppointment(db, created.workshopId, {
      customerName: "DEMO Solicitante Web",
      customerPhone: "600 000 004",
      licensePlate: "0004DEM",
      makeModel: "DEMO Renault Clio",
      scheduledFor: tomorrowSlot,
      reason: "DEMO: revisión previa a ITV",
      source: "public_request",
      privacyAccepted: true,
    });

    console.log("=== Taller DEMO creado con éxito en PostgreSQL ===");
    console.log(`Taller: DEMO — Taller Ejemplo Kavanio (slug: ${created.slug})`);
    console.log(`Correo DEMO: ${DEMO_EMAIL}`);
    console.log(`Contraseña DEMO temporal (guárdala ahora): ${DEMO_PASSWORD}`);
    console.log(`Enlace público de cita DEMO: /t/${created.slug}/cita`);
    console.log(`Enlace cliente coche 1 (con presupuesto): /s/${car1.trackingToken}`);
    console.log(`Enlace cliente coche 2 (en reparación): /s/${car2.trackingToken}`);
    console.log(`Enlace cliente coche 3 (listo): /s/${car3.trackingToken}`);
    console.log(
      "Recuerda: estos datos están marcados como DEMO y separados de cualquier taller real."
    );
  } finally {
    await closeDatabase();
  }
}

main().catch((err) => {
  console.error("Error creando taller DEMO:", err);
  process.exit(1);
});
