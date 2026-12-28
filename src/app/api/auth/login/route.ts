import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/db";
import { attachSessionCookie, createSessionRecord } from "@/lib/auth";
import { getClientIp, handleApiError } from "@/lib/http";
import { checkRateLimit } from "@/lib/rate-limit";
import { authenticateUser, getWorkshopById } from "@/lib/services";
import { loginSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const limit = checkRateLimit(`login:${ip}`, 25, 15 * 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        {
          error:
            "Demasiados intentos de inicio de sesión. Espera unos minutos.",
        },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = loginSchema.parse(body);
    const db = await getDb();

    const user = await authenticateUser(db, parsed.email, parsed.password);
    const workshop = await getWorkshopById(db, user.workshopId);
    const { rawToken, expiresAt } = await createSessionRecord(db, user.id);

    const res = NextResponse.json({
      user: { id: user.id, email: user.email, fullName: user.fullName },
      workshop: { id: workshop.id, name: workshop.name, slug: workshop.slug },
    });
    attachSessionCookie(res, rawToken, expiresAt);
    return res;
  } catch (err) {
    return handleApiError(err);
  }
}
