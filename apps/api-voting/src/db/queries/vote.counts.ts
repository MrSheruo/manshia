import type { SqlQuery } from "../../types/vote.types";

export const getVoteCountsFromDb = async (tx: SqlQuery, pollId: string) => {
  return tx<{ id: string; total: number }>`
    SELECT
      o.id,
      (COALESCE(COUNT(vsc.vote_id), 0) + COALESCE(SUM(vpa.points), 0)) AS total
    FROM poll_options o
    LEFT JOIN vote_single_choice vsc ON vsc.option_id = o.id
    LEFT JOIN vote_point_allocations vpa ON vpa.option_id = o.id
    WHERE o.poll_id = ${pollId}
    GROUP BY o.id
  `;
};
