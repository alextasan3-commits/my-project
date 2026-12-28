import { NextResponse } from "next/server";
import { pingDatabase } from "@/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await pingDatabase();
    return NextResponse.json({
      ok: true,
      service: "kavanio",
      db: "postgresql",
    });
  } catch (err) {
    console.error("[HEALTHCHECK ERROR]", err);
    return NextResponse.json(
      {
        ok: false,
        service: "kavanio",
        error: "No se pudo conectar con PostgreSQL.",
      },
      { status: 503 }
    );
  }
}
