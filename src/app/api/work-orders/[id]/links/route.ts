import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { requireApiSession } from "@/lib/auth";
import { getRequestOrigin, handleApiError } from "@/lib/http";
import { createTrackingLink } from "@/lib/services";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await requireApiSession();
  if (session instanceof NextResponse) return session;

  try {
    const { id } = await context.params;
    const body = await req.json().catch(() => ({}));
    const revokePrevious = Boolean(body?.revokePrevious);
    const ttlDays =
      typeof body?.ttlDays === "number" && body.ttlDays >= 1 && body.ttlDays <= 90
        ? Math.floor(body.ttlDays)
        : undefined;

    const db = await getDb();
    const created = await createTrackingLink(db, session.workshopId, id, {
      ttlDays,
      revokePrevious,
    });
    const origin = getRequestOrigin(req);

    return NextResponse.json(
      {
        id: created.id,
        rawToken: created.rawToken,
        expiresAt: created.expiresAt,
        trackingUrl: `${origin}/s/${created.rawToken}`,
      },
      { status: 201 }
    );
  } catch (err) {
    return handleApiError(err);
  }
}
