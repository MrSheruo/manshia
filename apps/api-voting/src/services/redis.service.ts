import Redis from "ioredis";
import { logger } from "../logger";

enum CircuitState {
  CLOSED, // Normal operation
  OPEN, // Failure threshold reached, rejecting requests
  HALF_OPEN, // Testing connection
}

export class RedisService {
  private client: Redis | null = null;
  private enabled = true;
  private state: CircuitState = CircuitState.CLOSED;
  private failureCount = 0;
  private lastFailureTime = 0;

  // Config
  private readonly FAILURE_THRESHOLD = 5;
  private readonly RESET_TIMEOUT_MS = 10000; // 10 seconds

  constructor() {
    const redisUrl = process.env.REDIS_URL;
    const redisDisabled =
      process.env.REDIS_DISABLED === "1" ||
      process.env.REDIS_DISABLED === "true";

    if (!redisUrl || redisDisabled) {
      this.enabled = false;
      logger.info("Redis disabled");
      return;
    }

    this.client = new Redis(redisUrl, {
      lazyConnect: true,
      retryStrategy: (times) => {
        // Linear backoff: 50ms, 100ms, 150ms... max 2s
        const delay = Math.min(times * 50, 2000);
        return delay;
      },
      maxRetriesPerRequest: 1, // Fail fast for circuit breaker
    });

    this.client.on("error", (err) => {
      logger.error(err, "Redis connection error");
      this.handleFailure();
    });

    this.client.on("connect", () => {
      logger.info("Redis connected");
      this.resetCircuit();
    });

    // Initial connect
    this.client.connect().catch(() => {
      // Error handled by 'error' listener
    });
  }

  private handleFailure() {
    this.failureCount++;
    this.lastFailureTime = Date.now();

    if (
      this.state === CircuitState.CLOSED &&
      this.failureCount >= this.FAILURE_THRESHOLD
    ) {
      this.state = CircuitState.OPEN;
      logger.warn("Redis Circuit Breaker OPENED");
    } else if (this.state === CircuitState.HALF_OPEN) {
      this.state = CircuitState.OPEN; // Re-open if probe failed
      logger.warn("Redis Circuit Breaker RE-OPENED (Probe failed)");
    }
  }

  private resetCircuit() {
    if (this.state !== CircuitState.CLOSED) {
      logger.info("Redis Circuit Breaker CLOSED (Recovered)");
    }
    this.state = CircuitState.CLOSED;
    this.failureCount = 0;
  }

  private checkCircuit() {
    if (this.state === CircuitState.OPEN) {
      const now = Date.now();
      if (now - this.lastFailureTime > this.RESET_TIMEOUT_MS) {
        this.state = CircuitState.HALF_OPEN;
        logger.info("Redis Circuit Breaker HALF-OPEN (Probing)");
        return true; // Allow one request
      }
      return false;
    }
    return true; // CLOSED or HALF_OPEN
  }

  /**
   * Execute a Redis command with circuit breaker protection
   */
  async safeCall<T>(
    operation: (client: Redis) => Promise<T>,
  ): Promise<T | null> {
    if (!this.enabled || !this.client) {
      return null;
    }

    if (!this.checkCircuit()) {
      return null; // Circuit is OPEN
    }

    try {
      const result = await operation(this.client);

      if (this.state === CircuitState.HALF_OPEN) {
        this.resetCircuit();
      }

      return result;
    } catch (error) {
      this.handleFailure();
      return null;
    }
  }

  // --- Vote Counting Methods ---

  private getVoteCountKey(pollId: string, optionId: string) {
    return `poll:${pollId}:option:${optionId}:count`;
  }

  async incrementVote(pollId: string, optionId: string): Promise<void> {
    await this.safeCall(async (redis) => {
      await redis.incr(this.getVoteCountKey(pollId, optionId));
    });
  }

  async incrementVotePoints(
    pollId: string,
    optionId: string,
    points: number,
  ): Promise<void> {
    await this.safeCall(async (redis) => {
      await redis.incrby(this.getVoteCountKey(pollId, optionId), points);
    });
  }

  async decrementVote(pollId: string, optionId: string): Promise<void> {
    await this.safeCall(async (redis) => {
      await redis.decr(this.getVoteCountKey(pollId, optionId));
    });
  }

  async decrementVotePoints(
    pollId: string,
    optionId: string,
    points: number,
  ): Promise<void> {
    await this.safeCall(async (redis) => {
      await redis.decrby(this.getVoteCountKey(pollId, optionId), points);
    });
  }

  async setVoteCount(
    pollId: string,
    optionId: string,
    count: number,
  ): Promise<void> {
    await this.safeCall(async (redis) => {
      await redis.set(this.getVoteCountKey(pollId, optionId), count);
    });
  }

  async getVoteCounts(
    pollId: string,
    optionIds: string[],
  ): Promise<Record<string, number> | null> {
    return this.safeCall(async (redis) => {
      if (optionIds.length === 0) return {};

      const keys = optionIds.map((id) => this.getVoteCountKey(pollId, id));
      const values = await redis.mget(keys);

      const counts: Record<string, number> = {};
      optionIds.forEach((id, index) => {
        counts[id] = parseInt(values[index] || "0", 10);
      });
      return counts;
    });
  }

  // --- Rate Limiting Methods ---

  async checkRateLimit(
    key: string,
    limit: number,
    windowSeconds: number,
  ): Promise<{ allowed: boolean; remaining: number }> {
    const result = await this.safeCall(async (redis) => {
      const pipeline = redis.pipeline();
      pipeline.incr(key);
      pipeline.expire(key, windowSeconds); // Ensure expiry is set on every access
      const results = await pipeline.exec();

      // Handle pipeline results: [[err, incrResult], [err, expireResult]]
      const count = results?.[0]?.[1] as number;

      return {
        allowed: count <= limit,
        remaining: Math.max(0, limit - count),
      };
    });

    if (!result) {
      // Redis unavailable: Fail OPEN (Allow request but log warning)
      // Or Fail CLOSED (Block request).
      // Requirement says "Should the vote still be accepted? (DB only)".
      // Rate limiting: "Fallback strategy".
      // Usually, fail open for Rate Limiting to avoid blocking legit users during outage.
      logger.warn("Redis unavailable for rate limiting, allowing request");
      return { allowed: true, remaining: 1 };
    }

    return result;
  }
}

export const redisService = new RedisService();
 