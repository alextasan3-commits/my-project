import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { requireApiSession } from "@/lib/auth";
import { handleApiError } from "@/lib/http";
import { getWorkshopById, updateWorkshopSettings } from "@/lib/services";
import { workshopSettingsSchema } from "@/lib/validation";

export async function GET() {
  const session = await requireApiSession();
  if (session instanceof NextResponse) return session;

  try {
    const db = await getDb();
    const workshop = await getWorkshopById(db, session.workshopId);
    return NextResponse.json({ workshop });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(req: NextRequest) {
  const session = await requireApiSession();
  if (session instanceof NextResponse) return session;

  try {
    const body = await req.json();
    const parsed = workshopSettingsSchema.parse(body);
    const db = await getDb();
    const workshop = await updateWorkshopSettings(db, session.workshopId, {
      name: parsed.name,
      phone: parsed.phone || undefined,
      address: parsed.address || undefined,
      openingHours: parsed.openingHours || undefined,
    });
    return NextResponse.json({ workshop });
  } catch (err) {
    return handleApiError(err);
  }
}
