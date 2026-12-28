import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { requireApiSession } from "@/lib/auth";
import { handleApiError } from "@/lib/http";
import { anonymizeCustomerData } from "@/lib/services";

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const session = await requireApiSession();
  if (session instanceof NextResponse) return session;

  try {
    const { id } = await context.params;
    const result = anonymizeCustomerData(getDb(), session.workshopId, id);
    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err);
  }
}
