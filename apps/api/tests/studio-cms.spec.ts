import { BadRequestException } from "@nestjs/common";
import { describe, expect, it } from "vitest";
import { StudioService } from "../src/modules/studio/studio.service";
import type { PrismaService } from "../src/infrastructure/prisma.service";

describe("Sprint 10 StudioService (SME Review Gate & Publish -> RAG Re-index)", () => {
  it("blocks publishing unapproved DRAFT content, then approves, publishes & re-indexes RAG chunks", async () => {
    const lesson = {
      id: "ls-uuid-1",
      slug: "human-heart-chambers",
      titleI18n: { en: "Human Heart", hi: "मानव हृदय" },
      summaryI18n: { en: "Double circulation", hi: "दोहरा परिसंचरण" },
      status: "DRAFT",
      experienceSlug: "human-heart-cutaway",
      primaryModality: "MARKERLESS_AR",
    };
    const reviews: Array<Record<string, unknown>> = [];
    let rawRagCalls = 0;

    const prismaMock = {
      lesson: {
        findUnique: async () => lesson,
        update: async ({ data }: { data: Record<string, unknown> }) => Object.assign(lesson, data),
      },
      contentReview: {
        create: async ({ data }: { data: Record<string, unknown> }) => {
          const row = { id: `rev-${reviews.length + 1}`, createdAt: new Date(), ...data };
          reviews.push(row);
          return row;
        },
        findMany: async () => reviews,
      },
      $executeRaw: async () => {
        rawRagCalls += 1;
        return 1;
      },
    } as unknown as PrismaService;

    const service = new StudioService(prismaMock);

    // 1. Publishing DRAFT directly MUST fail SME gate
    await expect(
      service.publishContent(
        { userId: "rev-user", role: "REVIEWER" },
        { entityType: "LESSON", entityId: lesson.id, overrideGate: false }
      )
    ).rejects.toBeInstanceOf(BadRequestException);

    // 2. SME Reviewer approves
    const approval = await service.recordReviewDecision(
      { userId: "rev-user", role: "REVIEWER" },
      { entityType: "LESSON", entityId: lesson.id, decision: "APPROVED", comment: "Verified NCERT facts." }
    );
    expect(approval.decision).toBe("APPROVED");
    expect(lesson.status).toBe("APPROVED");

    // 3. Publish succeeds & executes EN + HI pgvector re-index upserts
    const pub = await service.publishContent(
      { userId: "rev-user", role: "REVIEWER" },
      { entityType: "LESSON", entityId: lesson.id, overrideGate: false }
    );
    expect(pub.status).toBe("PUBLISHED");
    expect(pub.ragReindexed).toBe(true);
    expect(rawRagCalls).toBe(2);
    expect(reviews).toHaveLength(2);
  });
});
