import { Elysia } from "elysia";
import { authPlugin } from "../middleware/auth";
import { RateLimiter } from "../middleware/ratelimit";
import { voteService } from "../services/vote.service";
import { submitVoteSchema } from "@manshya/shared";

function unauthorized() {
  return {
    success: false,
    error: { code: "UNAUTHORIZED", message: "Login required" },
  };
}

function badRequest(message: string) {
  return {
    success: false,
    error: { code: "INVALID_INPUT", message },
  };
}

async function enforceVoteRateLimits(userId: string, pollId: string) {
  await RateLimiter.checkGlobalLimit();
  await RateLimiter.checkUserLimit(userId);
  await RateLimiter.checkUserPollLimit(userId, pollId);
}

export const voteRoutes = new Elysia({ prefix: "/votes" })
  .use(authPlugin)
  .post("/", async ({ body, user, set }) => {
    if (!user) {
      set.status = 401;
      return unauthorized();
    }

    const parseResult = submitVoteSchema.safeParse(body);
    if (!parseResult.success) {
      set.status = 400;
      return badRequest(parseResult.error.message);
    }
    const input = parseResult.data;

    await enforceVoteRateLimits(user.id, input.pollId);

    return voteService.submitVote(user.id, input);
  })
  .get("/:pollId/counts", async ({ params: { pollId } }) => {
    await RateLimiter.checkGlobalLimit();
    const counts = await voteService.getVoteCounts(pollId);

    const totalVotes = Object.values(counts).reduce((a, b) => a + b, 0);

    return { counts, totalVotes };
  })
  .get("/:pollId/my-vote", async ({ params: { pollId }, user, set }) => {
    if (!user) {
      set.status = 401;
      return unauthorized();
    }

    await RateLimiter.checkGlobalLimit();
    return voteService.getUserVote(pollId, user.id);
  });
