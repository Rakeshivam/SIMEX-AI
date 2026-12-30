import { Inject, Injectable } from "@nestjs/common";
import type { HealthCheckResponse } from "@simex/types";
import { PrismaService } from "../../infrastructure/prisma.service";
import { RedisService } from "../../infrastructure/redis.service";

@Injectable()
export class HealthService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(RedisService) private readonly redis: RedisService
  ) {}

  async check(): Promise<HealthCheckResponse> {
    const [postgres, redis] = await Promise.all([
      this.prisma.checkHealth(),
      this.redis.checkHealth(),
    ]);

    const allUp = postgres.status === "up" && redis.status === "up";

    return {
      status: allUp ? "ok" : "degraded",
      service: "simex-api",
      version: "0.1.0",
      timestamp: new Date().toISOString(),
      checks: {
        postgres,
        redis,
      },
    };
  }
}
