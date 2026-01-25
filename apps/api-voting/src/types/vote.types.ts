import type { SubmitVoteInput, VoteType } from "@manshya/shared";

export type SqlQuery = <T = any>(
  strings: TemplateStringsArray,
  ...values: any[]
) => Promise<T[]>;

export type SqlTransaction = SqlQuery;

export type VoteErrorCode =
  | "POLL_NOT_FOUND"
  | "POLL_CLOSED"
  | "INVALID_VOTE_TYPE"
  | "INVALID_OPTION"
  | "INVALID_POINTS";

export type VoteServiceError = {
  success: false;
  error: {
    code: VoteErrorCode;
    message: string;
  };
  status: number;
};

export type PollRow = {
  id: string;
  status: string;
  vote_type: VoteType;
  points_total: number;
};

export type PollOptionRow = {
  id: string;
};

export type VoteRow = {
  id: string;
  created_at: Date;
};

export type VoteIdRow = {
  id: string;
};

export type VoteSingleChoiceRow = {
  option_id: string;
};

export type VoteAllocationRow = {
  option_id: string;
  points: number;
};

export type OldVoteData = {
  type: VoteType;
  single?: string;
  allocations?: { optionId: string; points: number }[];
} | null;

export type SubmitVotePayload = {
  newVoteId: string;
  createdAt: Date;
  oldVoteData: OldVoteData;
  input: SubmitVoteInput;
};

export type { SubmitVoteInput, VoteType };
