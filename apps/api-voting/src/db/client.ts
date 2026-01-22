import { SQL } from "bun";

const dbUrl =
  process.env.DB_URL || "postgres://postgres:hero0123@localhost:5433/manshya";

if (!dbUrl) {
  throw new Error("DB_URL environment variable is not set");
}

export const sql = new SQL(dbUrl, {
  max: 20,
  idleTimeout: 30,
  connectionTimeout: 5,
});

export default sql;
