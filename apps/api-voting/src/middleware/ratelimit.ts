import { redisService } from "../services/redis.service";

export const LIMITS = {
  GLOBAL_SEC: 1000,
  USER_MIN: 10,
  USER_POLL_MIN: 3,
};

export class RateLimiter {
  static async checkGlobalLimit() {
    const key = "ratelimit:global";
    const { allowed } = await redisService.checkRateLimit(
      key,
      LIMITS.GLOBAL_SEC,
      1,
    );

    if (!allowed) {
      throw new Error("Global rate limit exceeded");
    }
  }

  static async checkUserLimit(userId: string) {
    const key = `ratelimit:user:${userId}`;
    const { allowed } = await redisService.checkRateLimit(
      key,
      LIMITS.USER_MIN,
      60,
    );

    if (!allowed) {
      throw new Error("User rate limit exceeded");
    }
  }

  static async checkUserPollLimit(userId: string, pollId: string) {
    const key = `ratelimit:user:${userId}:poll:${pollId}`;
    const { allowed } = await redisService.checkRateLimit(
      key,
      LIMITS.USER_POLL_MIN,
      60,
    );

    if (!allowed) {
      throw new Error("Poll rate limit exceeded");
    }
  }
}
