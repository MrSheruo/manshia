import type { VoteServiceError, VoteErrorCode } from "../types/vote.types";

const createVoteError = (
  code: VoteErrorCode,
  message: string,
  status: number,
): VoteServiceError => ({
  success: false,
  error: { code, message },
  status,
});

export const voteErrors = {
  pollNotFound: () =>
    createVoteError("POLL_NOT_FOUND", "Poll not found", 404),
  pollClosed: () =>
    createVoteError("POLL_CLOSED", "Voting is closed", 400),
  invalidVoteType: () =>
    createVoteError("INVALID_VOTE_TYPE", "Incorrect vote type", 400),
  invalidOption: (message = "Invalid option selected") =>
    createVoteError("INVALID_OPTION", message, 400),
  invalidPoints: (total: number) =>
    createVoteError(
      "INVALID_POINTS",
      `Total points must be exactly ${total}`,
      400,
    ),
};

export const voteErrorToHttp = (error: VoteServiceError) => ({
  status: error.status,
  body: {
    success: error.success,
    error: error.error,
  },
});
