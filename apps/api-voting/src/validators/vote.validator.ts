import type { PollRow, SubmitVoteInput } from "../types/vote.types";
import { voteErrors } from "../errors/vote.errors";

export const buildOptionIdSet = (options: { id: string }[]) =>
  new Set(options.map((o) => o.id));

export const ensurePollIsOpen = (poll: PollRow) => {
  if (poll.status !== "open") {
    throw voteErrors.pollClosed();
  }
};

export const ensureVoteTypeMatches = (
  poll: PollRow,
  input: SubmitVoteInput,
) => {
  if (poll.vote_type !== input.voteType) {
    throw voteErrors.invalidVoteType();
  }
};

export const validateSingleChoice = (
  input: SubmitVoteInput,
  validOptionIds: Set<string>,
) => {
  if (input.voteType !== "single_choice") return;
  if (!input.optionId || !validOptionIds.has(input.optionId)) {
    throw voteErrors.invalidOption();
  }
};

export const validatePointAllocations = (
  input: SubmitVoteInput,
  poll: PollRow,
  validOptionIds: Set<string>,
) => {
  if (input.voteType !== "points_allocation") return;

  const totalPoints = input.allocations.reduce((sum, a) => sum + a.points, 0);
  if (totalPoints !== poll.points_total) {
    throw voteErrors.invalidPoints(poll.points_total);
  }

  for (const alloc of input.allocations) {
    if (!validOptionIds.has(alloc.optionId)) {
      throw voteErrors.invalidOption(`Invalid option: ${alloc.optionId}`);
    }
  }
};

export const validateVoteInput = (
  poll: PollRow,
  input: SubmitVoteInput,
  validOptionIds: Set<string>,
) => {
  ensurePollIsOpen(poll);
  ensureVoteTypeMatches(poll, input);
  validateSingleChoice(input, validOptionIds);
  validatePointAllocations(input, poll, validOptionIds);
};
