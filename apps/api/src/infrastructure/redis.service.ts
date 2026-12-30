import { Inject, Injectable, OnModuleDestroy } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type { DependencyHealth } from "@simex/types";
import Redis from "ioredis";

@Injectable()
export class RedisService implements OnModuleDestroy {
  private client: Redis | null = null;

  constructor(@Inject(ConfigService) private readonly configService: ConfigService) {}

  getClient(): Redis {
    if (!this.client) {
      const redisUrl = this.configService.get<string>("REDIS_URL") ?? "redis://localhost:6379";
      this.client = new Redis(redisUrl, {
        lazyConnect: true,
        maxRetriesPerRequest: 1,
        enableOfflineQueue: false,
      });
      this.client.on("error", () => undefined);
    }
    return this.client;
  }

  async checkHealth(): Promise<DependencyHealth> {
    const start = Date.now();
    try {
      const client = this.getClient();
      if (client.status === "wait") {
        await client.connect();
      }
      const pong = await client.ping();
      return {
        status: pong === "PONG" ? "up" : "degraded",
        latencyMs: Date.now() - start,
      };
    } catch (err) {
      return {
        status: "down",
        latencyMs: Date.now() - start,
        message: err instanceof Error ? err.message : "Redis unreachable",
      };
    }
  }

  async onModuleDestroy(): Promise<void> {
    if (this.client) {
      await this.client.quit().catch(() => this.client?.disconnect());
      this.client = null;
    }
  }
}
