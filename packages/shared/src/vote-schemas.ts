import { z } from "zod";

export const voteTypeSchema = z.enum(["single_choice", "points_allocation"]);

export const singleChoiceVoteSchema = z.object({
  pollId: z.string().uuid(),
  voteType: z.literal("single_choice"),
  optionId: z.string().uuid(),
  allocations: z.undefined(),
});

export const pointAllocationVoteSchema = z.object({
  pollId: z.string().uuid(),
  voteType: z.literal("points_allocation"),
  optionId: z.undefined(),
  allocations: z
    .array(
      z.object({
        optionId: z.string().uuid(),
        points: z.number().int().min(0),
      }),
    )
    .min(1),
});

export const submitVoteSchema = z.discriminatedUnion("voteType", [
  singleChoiceVoteSchema,
  pointAllocationVoteSchema,
]);

export const voteResponseSchema = z.object({
  success: z.boolean(),
  vote: z.object({
    id: z.string().uuid(),
    pollId: z.string().uuid(),
    userId: z.string().uuid(),
    createdAt: z.string(),
    choice: z.string().optional(),
    allocations: z
      .array(
        z.object({
          optionId: z.string().uuid(),
          points: z.number(),
        }),
      )
      .optional(),
  }),
  counts: z.record(z.string(), z.number()),
});

export const voteCountsResponseSchema = z.object({
  counts: z.record(z.string(), z.number()),
  totalVotes: z.number(),
});

export const userVoteResponseSchema = z.object({
  vote: z
    .object({
      id: z.string().uuid(),
      choice: z.string().optional(),
      allocations: z
        .array(
          z.object({
            optionId: z.string().uuid(),
            points: z.number(),
          }),
        )
        .optional(),
      createdAt: z.string(),
    })
    .nullable(),
});

export type VoteType = z.infer<typeof voteTypeSchema>;
export type SubmitVoteInput = z.infer<typeof submitVoteSchema>;
export type VoteResponse = z.infer<typeof voteResponseSchema>;
export type VoteCountsResponse = z.infer<typeof voteCountsResponseSchema>;
export type UserVoteResponse = z.infer<typeof userVoteResponseSchema>;
