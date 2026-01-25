import type {
  SqlQuery,
  VoteAllocationRow,
  VoteIdRow,
  VoteRow,
  VoteSingleChoiceRow,
} from "../../types/vote.types";

export const getExistingVoteId = async (
  tx: SqlQuery,
  pollId: string,
  userId: string,
) => {
  const rows = await tx<VoteIdRow>`
    SELECT id
    FROM votes
    WHERE poll_id = ${pollId} AND user_id = ${userId}
  `;
  return rows[0] ?? null;
};

export const getVoteRecord = async (
  tx: SqlQuery,
  pollId: string,
  userId: string,
) => {
  const rows = await tx<VoteRow>`
    SELECT id, created_at
    FROM votes
    WHERE poll_id = ${pollId} AND user_id = ${userId}
  `;
  return rows[0] ?? null;
};

export const getSingleChoiceByVoteId = async (tx: SqlQuery, voteId: string) => {
  return tx<VoteSingleChoiceRow>`
    SELECT option_id
    FROM vote_single_choice
    WHERE vote_id = ${voteId}
  `;
};

export const getPointAllocationsByVoteId = async (
  tx: SqlQuery,
  voteId: string,
) => {
  return tx<VoteAllocationRow>`
    SELECT option_id, points
    FROM vote_point_allocations
    WHERE vote_id = ${voteId}
  `;
};

export const deleteVoteById = async (tx: SqlQuery, voteId: string) => {
  await tx`
    DELETE FROM votes
    WHERE id = ${voteId}
  `;
};

export const insertVote = async (
  tx: SqlQuery,
  pollId: string,
  userId: string,
) => {
  const rows = await tx<VoteRow>`
    INSERT INTO votes (poll_id, user_id)
    VALUES (${pollId}, ${userId})
    RETURNING id, created_at
  `;
  return rows[0];
};

export const insertSingleChoiceVote = async (
  tx: SqlQuery,
  voteId: string,
  optionId: string,
) => {
  await tx`
    INSERT INTO vote_single_choice (vote_id, option_id)
    VALUES (${voteId}, ${optionId})
  `;
};

export const insertPointAllocation = async (
  tx: SqlQuery,
  voteId: string,
  optionId: string,
  points: number,
) => {
  await tx`
    INSERT INTO vote_point_allocations (vote_id, option_id, points)
    VALUES (${voteId}, ${optionId}, ${points})
  `;
};
