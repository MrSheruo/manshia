import { sql } from "@/lib/db";

export async function withTx<T>(
  fn: (tx: typeof sql) => Promise<T>
): Promise<T> {
  const anySql = sql as any;

  if (typeof anySql.begin === "function") {
    // postgres.js (porsager/postgres)
    return anySql.begin(fn);
  }

  if (typeof anySql.transaction === "function") {
    // some drivers expose transaction()
    return anySql.transaction(fn);
  }

  // fallback
  await sql`BEGIN`;
  try {
    const res = await fn(sql);
    await sql`COMMIT`;
    return res;
  } catch (e) {
    await sql`ROLLBACK`;
    throw e;
  }
}
