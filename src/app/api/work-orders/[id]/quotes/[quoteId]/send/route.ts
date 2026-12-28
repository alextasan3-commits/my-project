import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { requireApiSession } from "@/lib/auth";
import { handleApiError } from "@/lib/http";
import { sendExistingQuote } from "@/lib/services";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string; quoteId: string }> }
) {
  const session = await requireApiSession();
  if (session instanceof NextResponse) return session;

  try {
    const { id, quoteId } = await context.params;
    const db = await getDb();
    const sent = await sendExistingQuote(db, session.workshopId, id, quoteId);
    return NextResponse.json(sent);
  } catch (err) {
    return handleApiError(err);
  }
}
