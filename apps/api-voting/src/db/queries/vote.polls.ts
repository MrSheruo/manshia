import type { PollRow, SqlQuery } from "../../types/vote.types";

export const getPollForVote = async (tx: SqlQuery, pollId: string) => {
  const rows = await tx<PollRow>`
    SELECT id, status, vote_type, points_total
    FROM polls
    WHERE id = ${pollId}
    FOR SHARE
  `;
  return rows[0] ?? null;
};
