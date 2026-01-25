import fs from "node:fs/promises";
import path from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import pino from "pino";
import { sql } from "./client";

const logger = pino({
  transport: {
    target: "pino-pretty",
  },
});

const RESET_LOCK_ID = "987654321";

type ActorRow = {
  id: string;
  full_name_ar: string;
  role: "super_admin" | "admin" | "user";
  email: string | null;
  phone: string | null;
  password_hash: string;
  national_id_hash: string;
  national_id_last4: string;
  birth_date: Date;
  address_details: string | null;
  created_at: Date;
  updated_at: Date;
};

const getArg = (name: string) => {
  const prefix = `--${name}=`;
  for (const arg of process.argv.slice(2)) {
    if (arg.startsWith(prefix)) return arg.slice(prefix.length);
  }
  return null;
};

const hashToken = (token: string) =>
  createHash("sha256").update(token).digest("hex");

const getActorById = async (actorId: string) => {
  const rows = await sql<ActorRow>`
    SELECT
      u.id,
      u.full_name_ar,
      u.role,
      u.email,
      u.phone,
      u.password_hash,
      u.national_id_hash,
      u.national_id_last4,
      u.birth_date,
      u.address_details,
      u.created_at,
      u.updated_at
    FROM users u
    WHERE u.id = ${actorId}
    LIMIT 1
  `;
  return rows[0] ?? null;
};

const getActorBySessionToken = async (token: string) => {
  const tokenHash = hashToken(token);
  const rows = await sql<ActorRow>`
    SELECT
      u.id,
      u.full_name_ar,
      u.role,
      u.email,
      u.phone,
      u.password_hash,
      u.national_id_hash,
      u.national_id_last4,
      u.birth_date,
      u.address_details,
      u.created_at,
      u.updated_at
    FROM sessions s
    JOIN users u ON u.id = s.user_id
    WHERE s.token_hash = ${tokenHash}
      AND s.expires_at > now()
    LIMIT 1
  `;
  return rows[0] ?? null;
};

const requireSuperAdminActor = async () => {
  const sessionToken = getArg("session-token");
  if (!sessionToken) {
    throw new Error("Missing --session-token for authorization");
  }

  const actor = await getActorBySessionToken(sessionToken);
  if (!actor) {
    throw new Error("Invalid or expired session token");
  }
  if (actor.role !== "super_admin") {
    throw new Error("User is not authorized to reset the database");
  }
  return actor;
};

const getSchemaPath = () =>
  path.join(
    path.dirname(fileURLToPath(import.meta.url)),
    "schema.sql",
  );

async function acquireLock() {
  await sql`SELECT pg_advisory_lock(${RESET_LOCK_ID})`;
}

async function releaseLock() {
  await sql`SELECT pg_advisory_unlock(${RESET_LOCK_ID})`;
}

export type ResetDatabaseInput = {
  actorId: string;
  reason?: string;
};

export const resetDatabase = async ({
  actorId,
  reason = "manual reset",
}: ResetDatabaseInput) => {
  const schemaPath = getSchemaPath();
  const actor = await getActorById(actorId);
  if (!actor) {
    throw new Error("Actor not found");
  }
  if (actor.role !== "super_admin") {
    throw new Error("User is not authorized to reset the database");
  }

  let schemaSql = "";
  try {
    schemaSql = await fs.readFile(schemaPath, "utf-8");
  } catch {
    throw new Error(`Schema file not found at ${schemaPath}`);
  }

  logger.info(
    { actorId: actor.id, actorName: actor.full_name_ar, reason },
    "Starting database reset",
  );
  await acquireLock();

  try {
    logger.info("Dropping public schema");
    await sql`DROP SCHEMA public CASCADE`;
    logger.info("Creating public schema");
    await sql`CREATE SCHEMA public`;
    await sql`GRANT ALL ON SCHEMA public TO postgres`;
    await sql`GRANT ALL ON SCHEMA public TO public`;

    logger.info("Applying base schema");
    await sql.begin(async (tx: any) => {
      await tx.unsafe(schemaSql);
    });

    logger.info("Reinserting actor user");
    const createdAtIso = new Date(actor.created_at).toISOString();
    const updatedAtIso = new Date(actor.updated_at).toISOString();
    const birthDateOnly = new Date(actor.birth_date)
      .toISOString()
      .slice(0, 10);

    await sql`
      INSERT INTO users (
        id,
        full_name_ar,
        email,
        phone,
        password_hash,
        national_id_hash,
        national_id_last4,
        birth_date,
        address_area_id,
        address_details,
        role,
        created_at,
        updated_at
      )
      VALUES (
        ${actor.id},
        ${actor.full_name_ar},
        ${actor.email},
        ${actor.phone},
        ${actor.password_hash},
        ${actor.national_id_hash},
        ${actor.national_id_last4},
        ${birthDateOnly},
        ${null},
        ${actor.address_details},
        ${actor.role},
        ${createdAtIso},
        ${updatedAtIso}
      )
    `;

    const meta = {
      reason,
      actor: {
        id: actor.id,
        name: actor.full_name_ar,
        role: actor.role,
      },
      performedAt: new Date().toISOString(),
    };

    logger.info("Writing audit log");
    await sql`
      INSERT INTO audit_logs (actor_id, action, entity, entity_id, meta)
      VALUES (
        ${actor.id},
        'reset database',
        'database',
        ${null},
        ${JSON.stringify(meta)}
      )
    `;

    logger.info("Database reset completed");
  } finally {
    await releaseLock();
  }
};

async function runReset() {
  const reason = getArg("reason") ?? "manual reset";
  const actor = await requireSuperAdminActor();

  try {
    await resetDatabase({ actorId: actor.id, reason });
  } catch (error) {
    logger.error(error, "Database reset failed");
    process.exitCode = 1;
  } finally {
    await sql.end();
  }
}

if (import.meta.main) {
  runReset();
}
