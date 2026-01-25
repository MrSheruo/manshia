import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { sql } from "./client";
import pino from "pino";

const logger = pino({
  transport: {
    target: "pino-pretty",
  },
});

// Advisory lock key (arbitrary 64-bit integer)
const MIGRATION_LOCK_ID = "123456789";

async function acquireLock() {
  logger.info("Attempting to acquire advisory lock...");
  // pg_advisory_lock blocks until lock is available
  await sql`SELECT pg_advisory_lock(${MIGRATION_LOCK_ID})`;
  logger.info("Advisory lock acquired.");
}

async function releaseLock() {
  logger.info("Releasing advisory lock...");
  await sql`SELECT pg_advisory_unlock(${MIGRATION_LOCK_ID})`;
  logger.info("Advisory lock released.");
}

async function ensureMigrationTable() {
  await sql`
    CREATE TABLE IF NOT EXISTS migrations (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `;
}

async function getAppliedMigrations() {
  const rows = await sql`SELECT name FROM migrations`;
  return new Set(rows.map((r: any) => r.name));
}

async function runMigrations() {
  try {
    await acquireLock();
    await ensureMigrationTable();

    const appliedMigrations = await getAppliedMigrations();
    const migrationsDir = path.join(
      path.dirname(fileURLToPath(import.meta.url)),
      "..",
      "migrations",
    );

    // Check if directory exists
    try {
      await fs.access(migrationsDir);
    } catch {
      logger.info("No migrations directory found. Skipping.");
      return;
    }

    const files = await fs.readdir(migrationsDir);
    const sqlFiles = files.filter((f) => f.endsWith(".sql")).sort(); // Run in alphabetical order

    for (const file of sqlFiles) {
      if (appliedMigrations.has(file)) {
        logger.debug(`Skipping already applied migration: ${file}`);
        continue;
      }

      logger.info(`Running migration: ${file}`);
      const filePath = path.join(migrationsDir, file);
      const content = await fs.readFile(filePath, "utf-8");

      await sql.begin(async (tx: any) => {
        // Run the SQL file content
        await tx.unsafe(content);
        // Record migration
        await tx`INSERT INTO migrations (name) VALUES (${file})`;
      });

      logger.info(`Migration applied successfully: ${file}`);
    }

    logger.info("All migrations completed.");
  } catch (error) {
    logger.error(error, "Migration failed");
    process.exit(1);
  } finally {
    // Release lock (though it releases on connection close too)
    await releaseLock();
    await sql.end();
  }
}

// Run if called directly
if (import.meta.main) {
  runMigrations();
}
