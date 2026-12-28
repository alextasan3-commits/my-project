import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { requireApiSession } from "@/lib/auth";
import { handleApiError } from "@/lib/http";
import { listCustomers } from "@/lib/services";

export async function GET(req: NextRequest) {
  const session = await requireApiSession();
  if (session instanceof NextResponse) return session;

  try {
    const q = req.nextUrl.searchParams.get("q") ?? undefined;
    const db = await getDb();
    const items = await listCustomers(db, session.workshopId, q);
    return NextResponse.json({ items });
  } catch (err) {
    return handleApiError(err);
  }
}
