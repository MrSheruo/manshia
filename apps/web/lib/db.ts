import postgres from "postgres";

const dbUrl =
  process.env.DATABASE_URL ??
  "postgres://postgres:hero0123@localhost:5433/manshya";

const SQL_KEY = Symbol.for("manshya.sql");

// type-safe global cache to prevent multiple connections in dev
const g = globalThis as unknown as {
  [SQL_KEY]?: postgres.Sql;
};

export const sql = g[SQL_KEY] ?? (g[SQL_KEY] = postgres(dbUrl));

export default sql;

