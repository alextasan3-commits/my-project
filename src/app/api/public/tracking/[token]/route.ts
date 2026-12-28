import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { handleApiError } from "@/lib/http";
import { resolvePublicTracking } from "@/lib/services";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await context.params;
    const db = await getDb();
    const data = await resolvePublicTracking(db, token, true);
    if (data.state !== "valid") {
      const status = data.state === "not_found" ? 404 : 410;
      return NextResponse.json({ state: data.state }, { status });
    }
    return NextResponse.json(data);
  } catch (err) {
    return handleApiError(err);
  }
}
