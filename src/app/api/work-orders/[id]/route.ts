import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { requireApiSession } from "@/lib/auth";
import { handleApiError } from "@/lib/http";
import {
  getWorkOrderDetail,
  setWorkOrderArchived,
  updateWorkOrderStatus,
} from "@/lib/services";
import { updateWorkOrderStatusSchema } from "@/lib/validation";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await requireApiSession();
  if (session instanceof NextResponse) return session;

  try {
    const { id } = await context.params;
    const db = await getDb();
    const detail = await getWorkOrderDetail(db, session.workshopId, id);
    return NextResponse.json({ workOrder: detail });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await requireApiSession();
  if (session instanceof NextResponse) return session;

  try {
    const { id } = await context.params;
    const body = await req.json();

    const db = await getDb();

    if (typeof body.isArchived === "boolean") {
      const updated = await setWorkOrderArchived(
        db,
        session.workshopId,
        id,
        body.isArchived
      );
      return NextResponse.json({ workOrder: updated });
    }

    const parsed = updateWorkOrderStatusSchema.parse(body);
    const updated = await updateWorkOrderStatus(db, session.workshopId, id, {
      status: parsed.status,
      publicNote: parsed.publicNote,
      eventNote: parsed.eventNote,
    });
    return NextResponse.json({ workOrder: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
