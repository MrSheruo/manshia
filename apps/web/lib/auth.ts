import { cookies } from "next/headers";
import { createHash, randomBytes } from "crypto";
import { sql } from "./db";
import type { UserRole } from "./roles";

export interface SessionInterface {
  id: string;
  full_name_ar: string;
  email: string | null;
  phone: string | null;
  role: UserRole;
  // status: string; // Removed as it doesn't exist on users table
}

// Constants (inlined to avoid workspace package resolution issues with Next.js)
const SESSION_COOKIE_NAME = "session_token";
const SESSION_DURATION_DAYS = 30;
const TOKEN_BYTES = 32;

/**
 * Generate a cryptographically secure token
 */
export function generateToken(): string {
  return randomBytes(TOKEN_BYTES).toString("hex");
}

/**
 * Hash a token using SHA-256
 */
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/**
 * Hash a national ID with pepper
 */
export function hashNationalId(nationalId: string): string {
  const pepper = process.env.NATIONAL_ID_PEPPER || "default-pepper-secret";
  return createHash("sha256")
    .update(nationalId + pepper)
    .digest("hex");
}

/**
 * Get the current session from cookies
 */
export async function getSession(): Promise<SessionInterface | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!rawToken) return null;

  const tokenHash = hashToken(rawToken);

  const rows = await sql`
    SELECT u.id, u.full_name_ar, u.email, u.phone, u.role
    FROM sessions s
    JOIN users u ON u.id = s.user_id
    WHERE s.token_hash = ${tokenHash}
      AND s.expires_at > now()
  `;

  if (rows.length === 0) return null;

  return rows[0] as SessionInterface;
}

/**
 * Create or update session and set cookie
 */
export async function createSession(userId: string): Promise<string> {
  const token = generateToken();
  const tokenHash = hashToken(token);
  const expiresAt = new Date(
    Date.now() + SESSION_DURATION_DAYS * 24 * 60 * 60 * 1000,
  );

  await sql`
    INSERT INTO sessions (user_id, token_hash, expires_at)
    VALUES (${userId}, ${tokenHash}, ${expiresAt})
    ON CONFLICT (user_id) DO UPDATE
    SET token_hash = EXCLUDED.token_hash,
        expires_at = EXCLUDED.expires_at,
        created_at = now()
  `;

  // Set cookie
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });

  return token;
}

/**
 * Clear session from DB and cookie
 */
export async function clearSession(): Promise<void> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (rawToken) {
    const tokenHash = hashToken(rawToken);
    await sql`DELETE FROM sessions WHERE token_hash = ${tokenHash}`;
  }

  cookieStore.delete(SESSION_COOKIE_NAME);
}
