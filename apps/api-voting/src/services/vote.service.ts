import { sql } from "../db/client";
import { withVoteTransaction } from "../db/transactions/vote.tx";
import { getPollForVote } from "../db/queries/vote.polls";
import { getPollOptionIds } from "../db/queries/vote.options";
import {
  deleteVoteById,
  getExistingVoteId,
  getPointAllocationsByVoteId,
  getSingleChoiceByVoteId,
  getVoteRecord,
  insertPointAllocation,
  insertSingleChoiceVote,
  insertVote,
} from "../db/queries/vote.votes";
import { getVoteCountsFromDb } from "../db/queries/vote.counts";
import { voteErrors } from "../errors/vote.errors";
import {
  buildOptionIdSet,
  ensurePollIsOpen,
  ensureVoteTypeMatches,
  validatePointAllocations,
  validateSingleChoice,
} from "../validators/vote.validator";
import type {
  OldVoteData,
  SqlTransaction,
  SubmitVoteInput,
  SubmitVotePayload,
  VoteType,
} from "../types/vote.types";
import { redisService } from "./redis.service";
import { logger } from "../logger";

export class VoteService {
  /**
   * Submit a vote (Insert or Update)
   */
  async submitVote(userId: string, input: SubmitVoteInput) {
    const { pollId, voteType } = input;

    return withVoteTransaction(async (tx) => {
      const poll = await getPollForVote(tx, pollId);
      if (!poll) {
        throw voteErrors.pollNotFound();
      }

      ensurePollIsOpen(poll);
      ensureVoteTypeMatches(poll, input);

      const options = await getPollOptionIds(tx, pollId);
      const validOptionIds = buildOptionIdSet(options);
      validateSingleChoice(input, validOptionIds);
      validatePointAllocations(input, poll, validOptionIds);

      const existingVote = await getExistingVoteId(tx, pollId, userId);
      const oldVoteData: OldVoteData = await this.getOldVoteData(
        tx,
        poll.vote_type,
        existingVote?.id ?? null,
      );

      if (existingVote) {
        await deleteVoteById(tx, existingVote.id);
      }

      const newVote = await insertVote(tx, pollId, userId);

      if (voteType === "single_choice") {
        await insertSingleChoiceVote(tx, newVote.id, input.optionId);
      } else {
        for (const alloc of input.allocations) {
          await insertPointAllocation(
            tx,
            newVote.id,
            alloc.optionId,
            alloc.points,
          );
        }
      }

      return {
        newVoteId: newVote.id,
        createdAt: newVote.created_at,
        oldVoteData,
        input,
      } as SubmitVotePayload;
    }).then(async (result) => {
      await this.updateRedisCounts(pollId, result);
      const counts = await this.getVoteCounts(pollId);

      return {
        success: true,
        vote: {
          id: result.newVoteId,
          pollId,
          userId,
          createdAt: result.createdAt.toISOString(),
          choice:
            result.input.voteType === "single_choice"
              ? result.input.optionId
              : undefined,
          allocations:
            result.input.voteType === "points_allocation"
              ? result.input.allocations
              : undefined,
        },
        counts,
      };
    });
  }

  async getVoteCounts(pollId: string) {
    const options = await getPollOptionIds(sql, pollId);
    const optionIds = options.map((o) => o.id);

    const cachedCounts = await redisService.getVoteCounts(pollId, optionIds);
    if (cachedCounts) {
      return cachedCounts;
    }

    const counts: Record<string, number> = {};
    const dbCounts = await getVoteCountsFromDb(sql, pollId);

    dbCounts.forEach((row) => {
      counts[row.id] = Number(row.total);
    });

    for (const [optId, count] of Object.entries(counts)) {
      await redisService.setVoteCount(pollId, optId, count);
    }

    return counts;
  }

  async getUserVote(pollId: string, userId: string) {
    const vote = await getVoteRecord(sql, pollId, userId);
    if (!vote) return null;

    const single = await getSingleChoiceByVoteId(sql, vote.id);
    const allocs = await getPointAllocationsByVoteId(sql, vote.id);

    return {
      vote: {
        id: vote.id,
        createdAt: vote.created_at.toISOString(),
        choice: single.length > 0 ? single[0].option_id : undefined,
        allocations:
          allocs.length > 0
            ? allocs.map((a) => ({ optionId: a.option_id, points: a.points }))
            : undefined,
      },
    };
  }

  private async getOldVoteData(
    tx: SqlTransaction,
    voteType: VoteType,
    voteId: string | null,
  ): Promise<OldVoteData> {
    if (!voteId) return null;

    if (voteType === "single_choice") {
      const sc = await getSingleChoiceByVoteId(tx, voteId);
      if (sc.length > 0) {
        return { type: "single_choice", single: sc[0].option_id };
      }
      return null;
    }

    const pa = await getPointAllocationsByVoteId(tx, voteId);
    return {
      type: "points_allocation",
      allocations: pa.map((r) => ({
        optionId: r.option_id,
        points: r.points,
      })),
    };
  }

  private async updateRedisCounts(
    pollId: string,
    result: SubmitVotePayload,
  ) {
    try {
      if (result.oldVoteData) {
        if (
          result.oldVoteData.type === "single_choice" &&
          result.oldVoteData.single
        ) {
          await redisService.decrementVote(pollId, result.oldVoteData.single);
        } else if (result.oldVoteData.allocations) {
          for (const alloc of result.oldVoteData.allocations) {
            await redisService.decrementVotePoints(
              pollId,
              alloc.optionId,
              alloc.points,
            );
          }
        }
      }

      if (
        result.input.voteType === "single_choice" &&
        result.input.optionId
      ) {
        await redisService.incrementVote(pollId, result.input.optionId);
      } else if (
        result.input.voteType === "points_allocation" &&
        result.input.allocations
      ) {
        for (const alloc of result.input.allocations) {
          await redisService.incrementVotePoints(
            pollId,
            alloc.optionId,
            alloc.points,
          );
        }
      }
    } catch (e) {
      logger.error(e, "Failed to update Redis counts");
    }
  }
}

export const voteService = new VoteService();
