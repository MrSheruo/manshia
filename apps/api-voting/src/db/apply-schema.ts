import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pino from "pino";
import { sql } from "./client";

const logger = pino({
  transport: {
    target: "pino-pretty",
  },
});

const getSchemaPath = () =>
  path.join(path.dirname(fileURLToPath(import.meta.url)), "schema.sql");

async function applySchema() {
  const schemaPath = getSchemaPath();
  let schemaSql = "";

  try {
    schemaSql = await fs.readFile(schemaPath, "utf-8");
  } catch {
    logger.error(`Schema file not found at ${schemaPath}`);
    process.exit(1);
  }

  try {
    logger.info("Applying base schema...");
    await sql.begin(async (tx: any) => {
      await tx.unsafe(schemaSql);
    });
    logger.info("Schema applied.");
  } catch (error) {
    logger.error(error, "Schema apply failed");
    process.exitCode = 1;
  } finally {
    await sql.end();
  }
}

if (import.meta.main) {
  applySchema();
}
