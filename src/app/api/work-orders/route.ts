import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { requireApiSession } from "@/lib/auth";
import { WORK_ORDER_STATUSES, type WorkOrderStatus } from "@/lib/constants";
import { getRequestOrigin, handleApiError } from "@/lib/http";
import { createWorkOrder, listWorkOrders } from "@/lib/services";
import { quickWorkOrderSchema } from "@/lib/validation";

export async function GET(req: NextRequest) {
  const session = await requireApiSession();
  if (session instanceof NextResponse) return session;

  try {
    const statusParam = req.nextUrl.searchParams.get("status");
    const includeArchived =
      req.nextUrl.searchParams.get("archived") === "true";

    const validStatus =
      statusParam &&
      (WORK_ORDER_STATUSES as readonly string[]).includes(statusParam)
        ? (statusParam as WorkOrderStatus)
        : undefined;

    const db = await getDb();
    const items = await listWorkOrders(db, session.workshopId, {
      status: validStatus,
      includeArchived,
    });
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
    const parsed = quickWorkOrderSchema.parse(body);
    const db = await getDb();
    const created = await createWorkOrder(db, session.workshopId, {
      customerName: parsed.customerName,
      customerPhone: parsed.customerPhone,
      customerEmail: parsed.customerEmail || undefined,
      licensePlate: parsed.licensePlate,
      makeModel: parsed.makeModel,
      year: parsed.year ?? null,
      summary: parsed.summary,
      publicNote: parsed.publicNote || undefined,
      createTrackingLink: parsed.createTrackingLink,
    });

    const origin = getRequestOrigin(req);
    return NextResponse.json(
      {
        ...created,
        trackingUrl: created.trackingToken
          ? `${origin}/s/${created.trackingToken}`
          : null,
      },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
