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

function shouldUseSecureCookies(): boolean {
  if (process.env.SECURE_COOKIES?.trim().toLowerCase() === "true") return true;
  if (process.env.SECURE_COOKIES?.trim().toLowerCase() === "false") return false;
  return Boolean(
    process.env.NODE_ENV === "production" &&
      (process.env.APP_URL?.startsWith("https://") ||
        process.env.RENDER_EXTERNAL_URL?.startsWith("https://"))
  );
}

export async function createSessionRecord(
  db: AppDatabase,
  userId: string
): Promise<{ rawToken: string; expiresAt: number }> {
  const rawToken = generateOpaqueToken(32);
  const tokenHash = hashToken(rawToken);
  const now = Date.now();
  const expiresAt = now + SESSION_TTL_MS;

  await db.insert(schema.sessions).values({
    id: generateId(),
    userId,
    tokenHash,
    expiresAt,
    createdAt: now,
  });

  return { rawToken, expiresAt };
}

export async function deleteSessionByRawToken(
  db: AppDatabase,
  rawToken: string | undefined
): Promise<void> {
  if (!rawToken) return;
  const tokenHash = hashToken(rawToken);
  await db
    .delete(schema.sessions)
    .where(eq(schema.sessions.tokenHash, tokenHash));
}

export async function resolveSessionByRawToken(
  db: AppDatabase,
  rawToken: string | undefined
): Promise<AuthSession | null> {
  if (!rawToken) return null;
  const tokenHash = hashToken(rawToken);
  const now = Date.now();

  const [row] = await db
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
    .limit(1);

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
  const db = await getDb();
  return resolveSessionByRawToken(db, rawToken);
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
  res.cookies.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    expires: new Date(expiresAt),
    secure: shouldUseSecureCookies(),
  });
}

export function clearSessionCookie(res: NextResponse): void {
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
    secure: shouldUseSecureCookies(),
  });
}
