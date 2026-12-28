import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { attachSessionCookie, createSessionRecord } from "@/lib/auth";
import { getClientIp, handleApiError } from "@/lib/http";
import { checkRateLimit } from "@/lib/rate-limit";
import { registerWorkshop } from "@/lib/services";
import { registerWorkshopSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const limit = checkRateLimit(`register:${ip}`, 10, 60 * 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Demasiados intentos de registro. Inténtalo más tarde." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = registerWorkshopSchema.parse(body);
    const db = await getDb();

    const created = await registerWorkshop(db, {
      workshopName: parsed.workshopName,
      ownerName: parsed.ownerName,
      email: parsed.email,
      password: parsed.password,
      phone: parsed.phone || undefined,
    });

    const { rawToken, expiresAt } = await createSessionRecord(
      db,
      created.userId
    );
    const res = NextResponse.json(
      {
        workshop: {
          id: created.workshopId,
          name: created.workshopName,
          slug: created.slug,
        },
        user: {
          id: created.userId,
          email: created.email,
        },
      },
      { status: 201 }
    );
    attachSessionCookie(res, rawToken, expiresAt);
    return res;
  } catch (err) {
    return handleApiError(err);
  }
}
