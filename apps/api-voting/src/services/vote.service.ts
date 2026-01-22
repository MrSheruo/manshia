import { sql } from "../db/client";
import { redisService } from "./redis.service";

import type { SubmitVoteInput, VoteType } from "@manshya/shared";
import { logger } from "../logger";

export class VoteService {
  /**
   * Submit a vote (Insert or Update)
   */
  async submitVote(userId: string, input: SubmitVoteInput) {
    const { pollId, voteType } = input;

    // Start Transaction
    return sql
      .begin(async (tx) => {
        // 1. Lock Poll & Validate
        const polls = await (tx as any)`
        SELECT id, status, vote_type, points_total 
        FROM polls 
        WHERE id = ${pollId} 
        FOR SHARE
      `;

        if (polls.length === 0) {
          throw {
            success: false,
            error: { code: "POLL_NOT_FOUND", message: "Poll not found" },
            status: 404,
          };
        }

        const poll = polls[0];

        if (poll.status !== "open") {
          throw {
            success: false,
            error: { code: "POLL_CLOSED", message: "Voting is closed" },
            status: 400,
          };
        }

        if (poll.vote_type !== voteType) {
          throw {
            success: false,
            error: {
              code: "INVALID_VOTE_TYPE",
              message: "Incorrect vote type",
            },
            status: 400,
          };
        }

        // 2. Validate Options
        const validOptions = await (tx as any)`
        SELECT id FROM poll_options WHERE poll_id = ${pollId}
      `;
        const validOptionIds = new Set(validOptions.map((o: any) => o.id));

        if (voteType === "single_choice") {
          if (!input.optionId || !validOptionIds.has(input.optionId)) {
            throw {
              success: false,
              error: {
                code: "INVALID_OPTION",
                message: "Invalid option selected",
              },
              status: 400,
            };
          }
        } else {
          // Points allocation
          const totalPoints = input.allocations.reduce(
            (sum, a) => sum + a.points,
            0,
          );
          if (totalPoints !== poll.points_total) {
            throw {
              success: false,
              error: {
                code: "INVALID_POINTS",
                message: `Total points must be exactly ${poll.points_total}`,
              },
              status: 400,
            };
          }

          for (const alloc of input.allocations) {
            if (!validOptionIds.has(alloc.optionId)) {
              throw {
                success: false,
                error: {
                  code: "INVALID_OPTION",
                  message: `Invalid option: ${alloc.optionId}`,
                },
                status: 400,
              };
            }
          }
        }

        // 3. Check for existing vote (and get details for Cache maintenance)
        const existingVotes = await (tx as any)`
        SELECT id FROM votes WHERE poll_id = ${pollId} AND user_id = ${userId}
      `;

        let oldVoteData: {
          type: VoteType;
          single?: string;
          allocations?: { optionId: string; points: number }[];
        } | null = null;

        if (existingVotes.length > 0) {
          const voteId = existingVotes[0].id;

          // Fetch details to know what to decrement
          if (poll.vote_type === "single_choice") {
            const sc =
              await (tx as any)`SELECT option_id FROM vote_single_choice WHERE vote_id = ${voteId}`;
            if (sc.length > 0) {
              oldVoteData = { type: "single_choice", single: sc[0].option_id };
            }
          } else {
            const pa =
              await (tx as any)`SELECT option_id, points FROM vote_point_allocations WHERE vote_id = ${voteId}`;
            oldVoteData = {
              type: "points_allocation",
              allocations: pa.map((r: any) => ({
                optionId: r.option_id,
                points: r.points,
              })),
            };
          }

          // DELETE old vote (Cascade deletes children)
          await (tx as any)`DELETE FROM votes WHERE id = ${voteId}`;
        }

        // 4. Insert New Vote
        const [newVote] = await (tx as any)`
        INSERT INTO votes (poll_id, user_id) VALUES (${pollId}, ${userId}) RETURNING id, created_at
      `;

        if (voteType === "single_choice") {
          await (tx as any)`
          INSERT INTO vote_single_choice (vote_id, option_id) 
          VALUES (${newVote.id}, ${input.optionId})
        `;
        } else {
          for (const alloc of input.allocations) {
            await (tx as any)`
            INSERT INTO vote_point_allocations (vote_id, option_id, points)
            VALUES (${newVote.id}, ${alloc.optionId}, ${alloc.points})
          `;
          }
        }

        // 5. Update Redis (Best effort)
        // We do this AFTER DB writes but BEFORE commit? No, usually AFTER commit in many systems,
        // but here we are in a transaction block. If we await redis here, and it fails, we shouldn't fail the transaction
        // if we want resilience. But the requirements say "Redis failure ... DB only".
        // So we wrap in try-catch/safeCall essentially provided by redisService.

        // But we can't do "After Commit" easily with `postgres.js` transaction wrapper unless we return data
        // and do it outside.

        // I will return the data needed for Redis update from the transaction block
        return {
          newVoteId: newVote.id,
          createdAt: newVote.created_at,
          oldVoteData,
          input,
        };
      })
      .then(async (result) => {
        // Transaction Committed. Now update Cache.
        try {
          // Decrement Old
          if (result.oldVoteData) {
            if (
              result.oldVoteData.type === "single_choice" &&
              result.oldVoteData.single
            ) {
              await redisService.decrementVote(
                pollId,
                result.oldVoteData.single,
              );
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

          // Increment New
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
          // Swallow error, DB is source of truth
        }

        // Fetch updated counts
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
    // Try Redis first
    // We need option IDs to query Redis.
    const options =
      await sql`SELECT id FROM poll_options WHERE poll_id = ${pollId}`;
    const optionIds = options.map((o) => o.id);

    const cachedCounts = await redisService.getVoteCounts(pollId, optionIds);
    if (cachedCounts) {
      return cachedCounts;
    }

    // Fallback to DB
    const counts: Record<string, number> = {};

    // Aggregate from DB
    // Need to handle both types. It's complex to sum both tables.
    // Actually, a poll is either single OR points. We can check type or just union.

    // Query optim:
    const dbCounts = await sql`
      SELECT o.id, 
        (COALESCE(count(vsc.vote_id), 0) + COALESCE(sum(vpa.points), 0)) as total
      FROM poll_options o
      LEFT JOIN vote_single_choice vsc ON vsc.option_id = o.id
      LEFT JOIN vote_point_allocations vpa ON vpa.option_id = o.id
      WHERE o.poll_id = ${pollId}
      GROUP BY o.id
    `;

    dbCounts.forEach((row) => {
      counts[row.id] = Number(row.total);
    });

    // Populate Redis
    for (const [optId, count] of Object.entries(counts)) {
      await redisService.setVoteCount(pollId, optId, count);
    }

    return counts;
  }

  async getUserVote(pollId: string, userId: string) {
    const votes = await sql`
      SELECT id, created_at FROM votes WHERE poll_id = ${pollId} AND user_id = ${userId}
    `;

    if (votes.length === 0) return null;

    const vote = votes[0];

    // Get details
    const single =
      await sql`SELECT option_id FROM vote_single_choice WHERE vote_id = ${vote.id}`;
    const allocs =
      await sql`SELECT option_id, points FROM vote_point_allocations WHERE vote_id = ${vote.id}`;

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
}

export const voteService = new VoteService();
