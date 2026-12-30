import { HttpException, HttpStatus, Inject, Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type { AiProviderId, AiQuotaStatus } from "@simex/types";
import { RedisService } from "../../infrastructure/redis.service";

@Injectable()
export class AiQuotaService {
  private readonly memoryFallback = new Map<string, number>();

  constructor(
    @Inject(RedisService) private readonly redisService: RedisService,
    @Inject(ConfigService) private readonly configService: ConfigService
  ) {}

  private getUtcDayKey(): { dateKey: string; resetsAtIso: string } {
    const now = new Date();
    const dateKey = now.toISOString().slice(0, 10);
    const nextMidnight = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0)
    );
    return { dateKey, resetsAtIso: nextMidnight.toISOString() };
  }

  private getDailyLimit(): number {
    return Number(this.configService.get<number>("AI_DAILY_QUOTA_FREE") ?? 20);
  }

  private getProvider(): AiProviderId {
    const configured = (this.configService.get<AiProviderId>("AI_DEFAULT_PROVIDER") ?? "mock") as AiProviderId;
    if (configured === "gemini" && !this.configService.get<string>("GEMINI_API_KEY")) return "mock";
    if (configured === "openai" && !this.configService.get<string>("OPENAI_API_KEY")) return "mock";
    if (configured === "anthropic" && !this.configService.get<string>("ANTHROPIC_API_KEY")) return "mock";
    return configured;
  }

  async getStatus(userId: string): Promise<AiQuotaStatus> {
    const { dateKey, resetsAtIso } = this.getUtcDayKey();
    const key = `simex:ai:quota:${userId}:${dateKey}`;
    const dailyLimit = this.getDailyLimit();

    let usedToday = 0;
    try {
      const client = this.redisService.getClient();
      if (client.status === "wait") await client.connect();
      const raw = await client.get(key);
      usedToday = raw ? Number(raw) : 0;
    } catch {
      usedToday = this.memoryFallback.get(key) ?? 0;
    }

    return {
      provider: this.getProvider(),
      usedToday,
      dailyLimit,
      remainingToday: Math.max(0, dailyLimit - usedToday),
      resetsAtIso,
    };
  }

  async consume(userId: string): Promise<AiQuotaStatus> {
    const { dateKey, resetsAtIso } = this.getUtcDayKey();
    const key = `simex:ai:quota:${userId}:${dateKey}`;
    const dailyLimit = this.getDailyLimit();

    let nextUsed = 1;
    try {
      const client = this.redisService.getClient();
      if (client.status === "wait") await client.connect();
      nextUsed = await client.incr(key);
      if (nextUsed === 1) {
        await client.expire(key, 86400);
      }
    } catch {
      nextUsed = (this.memoryFallback.get(key) ?? 0) + 1;
      this.memoryFallback.set(key, nextUsed);
    }

    if (nextUsed > dailyLimit) {
      throw new HttpException(
        {
          code: "ENTITLEMENT_QUOTA_EXCEEDED",
          message: `Daily free AI Tutor quota (${dailyLimit} questions) reached. Resets at ${resetsAtIso}.`,
        },
        HttpStatus.TOO_MANY_REQUESTS
      );
    }

    return {
      provider: this.getProvider(),
      usedToday: nextUsed,
      dailyLimit,
      remainingToday: Math.max(0, dailyLimit - nextUsed),
      resetsAtIso,
    };
  }
}
