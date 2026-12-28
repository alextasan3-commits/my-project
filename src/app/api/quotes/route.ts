import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { requireApiSession } from "@/lib/auth";
import { QUOTE_STATUSES, type QuoteStatus } from "@/lib/constants";
import { handleApiError } from "@/lib/http";
import { listQuotesForWorkshop } from "@/lib/services";

export async function GET(req: NextRequest) {
  const session = await requireApiSession();
  if (session instanceof NextResponse) return session;

  try {
    const statusParam = req.nextUrl.searchParams.get("status");
    const validStatus =
      statusParam && (QUOTE_STATUSES as readonly string[]).includes(statusParam)
        ? (statusParam as QuoteStatus)
        : undefined;

    const db = await getDb();
    const items = await listQuotesForWorkshop(
      db,
      session.workshopId,
      validStatus
    );
    return NextResponse.json({ items });
  } catch (err) {
    return handleApiError(err);
  }
}
