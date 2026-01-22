import { sql } from "@/lib/db";
import { NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";

export async function GET() {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json(
      { error: "Not allowed in production" },
      { status: 403 },
    );
  }

  try {
    const migrationDir = path.resolve(
      process.cwd(),
      "../../apps/apis/src/migrations",
    );

    // Check if directory exists
    try {
      await fs.access(migrationDir);
    } catch {
      return NextResponse.json(
        { error: `Migration directory not found at ${migrationDir}` },
        { status: 500 },
      );
    }

    const files = await fs.readdir(migrationDir);
    const sqlFiles = files
      .filter((f) => f.endsWith(".sql"))
      .sort((a, b) => a.localeCompare(b));

    // Drop and recreate schema
    await sql`DROP SCHEMA IF EXISTS public CASCADE`;
    await sql`CREATE SCHEMA public`;
    await sql`GRANT ALL ON SCHEMA public TO postgres`;
    await sql`GRANT ALL ON SCHEMA public TO public`;

    const results = [];

    for (const file of sqlFiles) {
      const filePath = path.join(migrationDir, file);
      const content = await fs.readFile(filePath, "utf-8");

      console.log(`Executing migration: ${file}`);
      // Simple split by ; isn't robust for complex SQL (e.g. functions),
      // but 'postgres' library usually handles multiple statements in one call.
      // However, postgres.js simple template tag might not handle multiple statements if not configured.
      // Usually it's better to verify. The simple() method checks for multiple statements.
      // But sql`` usually works if it's simple statements.
      // Let's try executing the whole file content.

      try {
        await sql.unsafe(content); // unsafe allows raw strings
        results.push({ file, status: "ok" });
      } catch (e) {
        console.error(`Error in ${file}:`, e);
        results.push({ file, status: "error", error: String(e) });
        // Stop on error? For a reset, maybe yes.
        throw e;
      }
    }

    return NextResponse.json({
      message: "Database reset complete",
      migrations: results,
    });
  } catch (error) {
    console.error("Reset failed:", error);
    return NextResponse.json(
      { error: "Reset failed", details: String(error) },
      { status: 500 },
    );
  }
}
