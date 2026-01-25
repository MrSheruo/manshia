import type { PollOptionRow, SqlQuery } from "../../types/vote.types";

export const getPollOptionIds = async (tx: SqlQuery, pollId: string) => {
  return tx<PollOptionRow>`
    SELECT id
    FROM poll_options
    WHERE poll_id = ${pollId}
  `;
};
