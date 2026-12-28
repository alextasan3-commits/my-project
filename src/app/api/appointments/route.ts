import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { requireApiSession } from "@/lib/auth";
import { handleApiError } from "@/lib/http";
import { createAppointment, listAppointments } from "@/lib/services";
import { createAppointmentSchema } from "@/lib/validation";

export async function GET() {
  const session = await requireApiSession();
  if (session instanceof NextResponse) return session;

  try {
    const db = await getDb();
    const items = await listAppointments(db, session.workshopId);
    return NextResponse.json({ items });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: NextRequest) {
  const session = await requireApiSession();
  if (session instanceof NextResponse) return session;

  try {
    const body = await req.json();
    const parsed = createAppointmentSchema.parse(body);
    const db = await getDb();
    const created = await createAppointment(db, session.workshopId, {
      customerName: parsed.customerName,
      customerPhone: parsed.customerPhone,
      customerEmail: parsed.customerEmail || undefined,
      licensePlate: parsed.licensePlate,
      makeModel: parsed.makeModel,
      scheduledFor: parsed.scheduledFor,
      reason: parsed.reason,
      source: "manual",
    });
    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
