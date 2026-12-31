import { ForbiddenException } from "@nestjs/common";
import { describe, expect, it } from "vitest";
import { ArSessionsService } from "../src/modules/ar-sessions/ar-sessions.service";
import type { PrismaService } from "../src/infrastructure/prisma.service";
import type { CatalogService } from "../src/modules/catalog/catalog.service";

describe("Sprint 8 AR Sessions Telemetry API (metadata only)", () => {
  it("creates, completes, and blocks cross-learner access to AR sessions", async () => {
    const store = new Map<string, Record<string, unknown>>();
    const prismaMock = {
      arSession: {
        create: async ({ data }: { data: Record<string, unknown> }) => {
          const row = {
            id: "ar-uuid-1",
            planesDetected: 0,
            componentsSelectedCount: 0,
            durationSeconds: 0,
            trackingFailureReasons: [],
            startedAt: new Date(),
            endedAt: null,
            ...data,
          };
          store.set("ar-uuid-1", row);
          return row;
        },
        findUnique: async ({ where }: { where: { id: string } }) => store.get(where.id) ?? null,
        update: async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
          const row = store.get(where.id)!;
          Object.assign(row, data);
          return row;
        },
        findMany: async () => Array.from(store.values()),
      },
    } as unknown as PrismaService;

    let activeProfileId = "prof-owner";
    const catalogMock = {
      resolveScope: async () => ({ learnerProfileId: activeProfileId }),
    } as unknown as CatalogService;

    const service = new ArSessionsService(prismaMock, catalogMock);
    const created = await service.createSession("u1", {
      experienceSlug: "human-heart-cutaway",
      platform: "ANDROID",
      deviceTier: "LOW",
      arSupported: true,
      fallbackTo3d: false,
      outcome: "ACTIVE",
    });
    expect(created.outcome).toBe("ACTIVE");

    const completed = await service.completeSession("u1", created.id, {
      outcome: "COMPLETED",
      planesDetected: 2,
      componentsSelectedCount: 4,
      durationSeconds: 82,
      trackingFailureReasons: ["InsufficientLight"],
    });
    expect(completed.outcome).toBe("COMPLETED");
    expect(completed.planesDetected).toBe(2);

    activeProfileId = "prof-other";
    await expect(
      service.completeSession("u2", created.id, {
        outcome: "FALLBACK_3D",
        planesDetected: 0,
        componentsSelectedCount: 0,
        durationSeconds: 0,
      })
    ).rejects.toBeInstanceOf(ForbiddenException);
  });
});
