import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { and, eq, gt } from "drizzle-orm";
import { getDb, schema, type AppDatabase } from "@/db";
import { SESSION_COOKIE_NAME, SESSION_TTL_MS } from "./constants";
import { generateId, generateOpaqueToken, hashToken } from "./crypto";

export interface AuthSession {
  sessionId: string;
  userId: string;
  workshopId: string;
  email: string;
  fullName: string;
  role: string;
  workshopName: string;
  workshopSlug: string;
  workshopIsDemo: boolean;
}

export async function createSessionRecord(
  db: AppDatabase,
  userId: string
): Promise<{ rawToken: string; expiresAt: number }> {
  const rawToken = generateOpaqueToken(32);
  const tokenHash = hashToken(rawToken);
  const now = Date.now();
  const expiresAt = now + SESSION_TTL_MS;

  db.insert(schema.sessions)
    .values({
      id: generateId(),
      userId,
      tokenHash,
      expiresAt,
      createdAt: now,
    })
    .run();

  return { rawToken, expiresAt };
}

export function deleteSessionByRawToken(
  db: AppDatabase,
  rawToken: string | undefined
): void {
  if (!rawToken) return;
  const tokenHash = hashToken(rawToken);
  db.delete(schema.sessions)
    .where(eq(schema.sessions.tokenHash, tokenHash))
    .run();
}

export function resolveSessionByRawToken(
  db: AppDatabase,
  rawToken: string | undefined
): AuthSession | null {
  if (!rawToken) return null;
  const tokenHash = hashToken(rawToken);
  const now = Date.now();

  const row = db
    .select({
      sessionId: schema.sessions.id,
      userId: schema.users.id,
      workshopId: schema.workshops.id,
      email: schema.users.email,
      fullName: schema.users.fullName,
      role: schema.users.role,
      workshopName: schema.workshops.name,
      workshopSlug: schema.workshops.slug,
      workshopIsDemo: schema.workshops.isDemo,
    })
    .from(schema.sessions)
    .innerJoin(schema.users, eq(schema.sessions.userId, schema.users.id))
    .innerJoin(
      schema.workshops,
      eq(schema.users.workshopId, schema.workshops.id)
    )
    .where(
      and(
        eq(schema.sessions.tokenHash, tokenHash),
        gt(schema.sessions.expiresAt, now)
      )
    )
    .get();

  if (!row) return null;

  return {
    ...row,
    workshopIsDemo: Boolean(row.workshopIsDemo),
  };
}

export async function getCurrentSession(): Promise<AuthSession | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) return null;
  return resolveSessionByRawToken(getDb(), rawToken);
}

export async function requirePageSession(): Promise<AuthSession> {
  const session = await getCurrentSession();
  if (!session) {
    redirect("/login");
  }
  return session;
}

export async function requireApiSession(): Promise<AuthSession | NextResponse> {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json(
      { error: "Necesitas iniciar sesión para acceder a este recurso." },
      { status: 401 }
    );
  }
  return session;
}

export function attachSessionCookie(
  res: NextResponse,
  rawToken: string,
  expiresAt: number
): void {
  // En local/HTTP de pruebas no se activa `secure` para que las cookies funcionen.
  // En producción HTTPS debe usarse SECURE_COOKIES=true o NODE_ENV=production detrás de HTTPS.
  const isHttpsProduction =
    process.env.NODE_ENV === "production" &&
    (process.env.APP_URL?.startsWith("https://") ||
      process.env.SECURE_COOKIES === "true");

  res.cookies.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    expires: new Date(expiresAt),
    secure: Boolean(isHttpsProduction),
  });
}

export function clearSessionCookie(res: NextResponse): void {
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}
