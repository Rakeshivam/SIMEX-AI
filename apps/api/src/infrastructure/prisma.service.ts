import { Injectable, OnModuleDestroy } from "@nestjs/common";
import { PrismaClient } from "@prisma/client";
import type { DependencyHealth } from "@simex/types";

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  async onModuleDestroy(): Promise<void> {
    await this.$disconnect().catch(() => undefined);
  }

  async checkHealth(): Promise<DependencyHealth> {
    const start = Date.now();
    try {
      await this.$queryRaw`SELECT 1`;
      return { status: "up", latencyMs: Date.now() - start };
    } catch (err) {
      return {
        status: "down",
        latencyMs: Date.now() - start,
        message: err instanceof Error ? err.message : "Database unreachable",
      };
    }
  }
}
