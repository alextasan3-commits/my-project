import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { getClientIp, handleApiError } from "@/lib/http";
import { checkRateLimit } from "@/lib/rate-limit";
import { createAppointment, getPublicWorkshopBySlug } from "@/lib/services";
import { publicAppointmentSchema } from "@/lib/validation";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const ip = getClientIp(req);
    const limit = checkRateLimit(
      `public-appt:${slug}:${ip}`,
      12,
      60 * 60 * 1000
    );
    if (!limit.allowed) {
      return NextResponse.json(
        {
          error:
            "Has enviado demasiadas solicitudes seguidas. Inténtalo de nuevo más tarde.",
        },
        { status: 429 }
      );
    }

    const db = await getDb();
    const workshop = await getPublicWorkshopBySlug(db, slug);
    if (!workshop) {
      return NextResponse.json(
        { error: "Taller no encontrado." },
        { status: 404 }
      );
    }

    const body = await req.json();
    const parsed = publicAppointmentSchema.parse(body);

    // Honeypot anti-spam: si un bot rellena `website`, rechazamos silenciosamente
    if (parsed.website && parsed.website.length > 0) {
      return NextResponse.json({ ok: true, status: "pending" }, { status: 201 });
    }

    const created = await createAppointment(db, workshop.id, {
      customerName: parsed.customerName,
      customerPhone: parsed.customerPhone,
      customerEmail: parsed.customerEmail || undefined,
      licensePlate: parsed.licensePlate,
      makeModel: parsed.makeModel,
      scheduledFor: parsed.scheduledFor,
      reason: parsed.reason,
      source: "public_request",
      privacyAccepted: true,
    });

    return NextResponse.json(
      {
        appointmentId: created.appointmentId,
        status: created.status,
        workshopName: workshop.name,
      },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
