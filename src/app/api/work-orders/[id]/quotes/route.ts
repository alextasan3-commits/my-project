import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { requireApiSession } from "@/lib/auth";
import { handleApiError } from "@/lib/http";
import { saveQuoteForWorkOrder } from "@/lib/services";
import { saveQuoteSchema } from "@/lib/validation";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await requireApiSession();
  if (session instanceof NextResponse) return session;

  try {
    const { id } = await context.params;
    const body = await req.json();
    const parsed = saveQuoteSchema.parse(body);
    const db = await getDb();
    const saved = await saveQuoteForWorkOrder(db, session.workshopId, id, {
      quoteId: parsed.quoteId,
      title: parsed.title,
      notes: parsed.notes || undefined,
      items: parsed.items,
      sendNow: parsed.sendNow,
    });
    return NextResponse.json(saved, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
