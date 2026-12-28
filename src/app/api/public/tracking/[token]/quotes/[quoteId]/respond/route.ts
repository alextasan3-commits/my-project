import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { getClientIp, handleApiError } from "@/lib/http";
import { checkRateLimit } from "@/lib/rate-limit";
import { respondToQuoteByToken } from "@/lib/services";
import { customerQuoteResponseSchema } from "@/lib/validation";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ token: string; quoteId: string }> }
) {
  try {
    const { token, quoteId } = await context.params;
    const ip = getClientIp(req);
    const limit = checkRateLimit(
      `quote-respond:${ip}:${quoteId}`,
      15,
      15 * 60 * 1000
    );
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Demasiados intentos. Espera unos minutos." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = customerQuoteResponseSchema.parse(body);
    const db = await getDb();
    const result = await respondToQuoteByToken(db, token, quoteId, {
      decision: parsed.decision,
      respondedByName: parsed.respondedByName,
      responseNote: parsed.responseNote || undefined,
    });
    return NextResponse.json(result);
  } catch (err) {
    return handleApiError(err);
  }
}
