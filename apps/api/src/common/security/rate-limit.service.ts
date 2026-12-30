import { HttpException, HttpStatus, Inject, Injectable } from "@nestjs/common";
import { RedisService } from "../../infrastructure/redis.service";

interface MemoryBucket {
  count: number;
  resetAtMs: number;
}

@Injectable()
export class RateLimitService {
  private readonly fallbackBuckets = new Map<string, MemoryBucket>();

  constructor(@Inject(RedisService) private readonly redisService: RedisService) {}

  async enforce(bucketKey: string, maxRequests: number, windowSeconds: number): Promise<void> {
    const key = `simex:rl:${bucketKey}`;
    try {
      const client = this.redisService.getClient();
      if (client.status === "wait") {
        await client.connect();
      }
      const count = await client.incr(key);
      if (count === 1) {
        await client.expire(key, windowSeconds);
      }
      if (count > maxRequests) {
        throw new HttpException(
          {
            code: "RATE_LIMIT_EXCEEDED",
            message: "Too many requests. Please wait before retrying.",
            details: { retryAfterSeconds: windowSeconds },
          },
          HttpStatus.TOO_MANY_REQUESTS
        );
      }
      return;
    } catch (err) {
      if (err instanceof HttpException) throw err;
      // Bounded in-memory fallback when Redis is transiently unavailable in local/test dev
      const now = Date.now();
      const entry = this.fallbackBuckets.get(key);
      if (!entry || entry.resetAtMs <= now) {
        if (this.fallbackBuckets.size > 2000) this.fallbackBuckets.clear();
        this.fallbackBuckets.set(key, { count: 1, resetAtMs: now + windowSeconds * 1000 });
        return;
      }
      entry.count += 1;
      if (entry.count > maxRequests) {
        throw new HttpException(
          {
            code: "RATE_LIMIT_EXCEEDED",
            message: "Too many requests. Please wait before retrying.",
            details: { retryAfterSeconds: Math.ceil((entry.resetAtMs - now) / 1000) },
          },
          HttpStatus.TOO_MANY_REQUESTS
        );
      }
    }
  }
}
