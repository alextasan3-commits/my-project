import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { requireApiSession } from "@/lib/auth";
import { handleApiError } from "@/lib/http";
import { revokeTrackingLink } from "@/lib/services";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string; linkId: string }> }
) {
  const session = await requireApiSession();
  if (session instanceof NextResponse) return session;

  try {
    const { id, linkId } = await context.params;
    const db = await getDb();
    const revoked = await revokeTrackingLink(db, session.workshopId, id, linkId);
    return NextResponse.json(revoked);
  } catch (err) {
    return handleApiError(err);
  }
}
