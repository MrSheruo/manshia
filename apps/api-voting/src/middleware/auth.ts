import { Elysia } from "elysia";
import { createHash } from "node:crypto";
import { sql } from "../db/client";

const SESSION_COOKIE_NAME = "session_token";

export interface UserContext {
  id: string;
  full_name_ar: string;
  role: "super_admin" | "admin" | "user";
}

// Replicating logic from apps/web/lib/auth.ts
function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

type UserRow = UserContext;

async function findUserByToken(token: string): Promise<UserContext | null> {
  const tokenHash = hashToken(token);
  const rows = await sql<UserRow[]>`
    SELECT u.id, u.full_name_ar, u.role
    FROM sessions s
    JOIN users u ON u.id = s.user_id
    WHERE s.token_hash = ${tokenHash}
      AND s.expires_at > now()
    LIMIT 1
  `;

  return rows[0] ?? null;
}

async function attachUserFromCookie(sessionToken?: string) {
  if (!sessionToken) {
    return { user: null };
  }

  try {
    const user = await findUserByToken(sessionToken);
    return { user };
  } catch (err) {
    console.error("Auth error", err);
    return { user: null };
  }
}
/**
 *
 * A middleware to check authorization
 *
 */
export const authPlugin = (app: Elysia) =>
  app
    .derive(({ cookie: { session_token } }) =>
      attachUserFromCookie(session_token?.value as string | undefined),
    )
    .macro(({ onBeforeHandle }) => ({
      requireAuth(enabled: boolean) {
        if (!enabled) return;
        onBeforeHandle(({ user, error }: any) => {
          if (!user) return error(401, { error: "Unauthorized" });
        });
      },
    }));
