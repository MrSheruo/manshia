import { sql } from "../client";
import type { SqlTransaction } from "../../types/vote.types";

export const withVoteTransaction = async <T>(
  handler: (tx: SqlTransaction) => Promise<T>,
) => {
  return sql.begin(async (tx) => handler(tx as SqlTransaction));
};
