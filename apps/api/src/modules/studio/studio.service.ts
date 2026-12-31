import { BadRequestException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import type {
  ContentStatus,
  I18nText,
  StudioDashboardSummary,
  StudioExperienceRow,
  StudioLessonRow,
  StudioPublishResult,
  StudioReviewRecord,
  UserRole,
} from "@simex/types";
import type {
  StudioBindComponentsInput,
  StudioPublishInput,
  StudioReviewDecisionInput,
  StudioUpdateLessonTranslationInput,
} from "@simex/validation";
import { PrismaService } from "../../infrastructure/prisma.service";
import { computeLocalEmbedding, toPgVectorLiteral } from "../ai/embedding.util";

@Injectable()
export class StudioService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  async getDashboard(): Promise<StudioDashboardSummary> {
    const [
      publishedLessons,
      publishedExperiences,
      publishedSimulations,
      publishedAssessments,
      activeRagChunks,
      pendingLessons,
      pendingExperiences,
    ] = await Promise.all([
      this.prisma.lesson.count({ where: { status: "PUBLISHED" } }),
      this.prisma.experience.count({ where: { status: "PUBLISHED" } }),
      this.prisma.simulation.count({ where: { status: "PUBLISHED" } }),
      this.prisma.assessment.count({ where: { status: "PUBLISHED" } }),
      this.prisma.aIRetrievalChunk.count({ where: { isActive: true } }),
      this.prisma.lesson.count({ where: { status: { in: ["DRAFT", "IN_REVIEW"] } } }),
      this.prisma.experience.count({ where: { status: { in: ["DRAFT", "IN_REVIEW"] } } }),
    ]);

    return {
      publishedLessons,
      publishedExperiences,
      publishedSimulations,
      publishedAssessments,
      activeRagChunks,
      pendingReviewItems: pendingLessons + pendingExperiences,
    };
  }

  async listLessons(): Promise<StudioLessonRow[]> {
    const rows = await this.prisma.lesson.findMany({
      orderBy: { slug: "asc" },
    });
    return rows.map((row) => ({
      id: row.id,
      slug: row.slug,
      titleI18n: row.titleI18n as unknown as I18nText,
      summaryI18n: row.summaryI18n as unknown as I18nText,
      status: row.status,
      experienceSlug: row.experienceSlug,
      primaryModality: row.primaryModality,
    }));
  }

  async listExperiences(): Promise<StudioExperienceRow[]> {
    const rows = await this.prisma.experience.findMany({
      orderBy: { slug: "asc" },
    });
    return rows.map((row) => {
      const rawComps = Array.isArray(row.componentAnnotationsI18n) ? row.componentAnnotationsI18n : [];
      return {
        id: row.id,
        slug: row.slug,
        titleI18n: row.titleI18n as unknown as I18nText,
        status: row.status,
        currentVersion: row.currentVersion,
        components: rawComps.map((c) => {
          const item = c as Record<string, unknown>;
          return {
            componentId: String(item.componentId ?? ""),
            meshName: String(item.meshName ?? ""),
            layerId: String(item.layerId ?? ""),
            titleI18n: (item.titleI18n ?? { en: "" }) as I18nText,
            summaryI18n: (item.summaryI18n ?? { en: "" }) as I18nText,
          };
        }),
      };
    });
  }

  async updateLessonTranslation(
    lessonId: string,
    actor: { userId: string; role: UserRole },
    input: StudioUpdateLessonTranslationInput
  ): Promise<StudioLessonRow> {
    const existing = await this.prisma.lesson.findUnique({ where: { id: lessonId } });
    if (!existing) {
      throw new NotFoundException({ code: "LESSON_NOT_FOUND", message: "Lesson not found." });
    }

    const nextStatus: ContentStatus = input.submitForReview ? "IN_REVIEW" : "DRAFT";
    const updated = await this.prisma.lesson.update({
      where: { id: lessonId },
      data: {
        titleI18n: input.titleI18n as object,
        summaryI18n: input.summaryI18n as object,
        status: nextStatus,
      },
    });

    if (input.submitForReview) {
      await this.prisma.contentReview.create({
        data: {
          entityType: "LESSON",
          entityId: updated.id,
          entitySlug: updated.slug,
          reviewerUserId: actor.userId,
          reviewerRole: actor.role,
          decision: "SUBMITTED",
          comment: "Submitted bilingual EN/HI update for SME review.",
          versionNumber: 1,
          ragReindexed: false,
        },
      });
    }

    return {
      id: updated.id,
      slug: updated.slug,
      titleI18n: updated.titleI18n as unknown as I18nText,
      summaryI18n: updated.summaryI18n as unknown as I18nText,
      status: updated.status,
      experienceSlug: updated.experienceSlug,
      primaryModality: updated.primaryModality,
    };
  }

  async bindExperienceComponents(
    experienceId: string,
    input: StudioBindComponentsInput
  ): Promise<StudioExperienceRow> {
    const existing = await this.prisma.experience.findUnique({ where: { id: experienceId } });
    if (!existing) {
      throw new NotFoundException({ code: "EXPERIENCE_NOT_FOUND", message: "Experience not found." });
    }

    const prevComps = Array.isArray(existing.componentAnnotationsI18n)
      ? (existing.componentAnnotationsI18n as Array<Record<string, unknown>>)
      : [];

    const merged = input.components.map((comp) => {
      const prior = prevComps.find((p) => p.componentId === comp.componentId);
      return {
        componentId: comp.componentId,
        meshName: comp.meshName,
        layerId: comp.layerId,
        titleI18n: comp.titleI18n,
        summaryI18n: comp.summaryI18n,
        cameraTarget: prior?.cameraTarget ?? [0, 0, 0],
        pinOffset: prior?.pinOffset ?? [0, 0.2, 0],
      };
    });

    const updated = await this.prisma.experience.update({
      where: { id: experienceId },
      data: {
        componentAnnotationsI18n: merged as object,
        status: "IN_REVIEW",
      },
    });

    return {
      id: updated.id,
      slug: updated.slug,
      titleI18n: updated.titleI18n as unknown as I18nText,
      status: updated.status,
      currentVersion: updated.currentVersion,
      components: merged.map((c) => ({
        componentId: c.componentId,
        meshName: c.meshName,
        layerId: c.layerId,
        titleI18n: c.titleI18n,
        summaryI18n: c.summaryI18n,
      })),
    };
  }

  async recordReviewDecision(
    actor: { userId: string; role: UserRole },
    input: StudioReviewDecisionInput
  ): Promise<StudioReviewRecord> {
    const targetStatus: ContentStatus =
      input.decision === "APPROVED" ? "APPROVED" : "DRAFT";

    let slug = "";
    let versionNumber = 1;

    if (input.entityType === "LESSON") {
      const row = await this.prisma.lesson.update({
        where: { id: input.entityId },
        data: { status: targetStatus },
      });
      slug = row.slug;
    } else if (input.entityType === "EXPERIENCE") {
      const row = await this.prisma.experience.update({
        where: { id: input.entityId },
        data: { status: targetStatus },
      });
      slug = row.slug;
      versionNumber = row.currentVersion;
    } else {
      const row = await this.prisma.simulation.update({
        where: { id: input.entityId },
        data: { status: targetStatus },
      });
      slug = row.slug;
      versionNumber = row.version;
    }

    const review = await this.prisma.contentReview.create({
      data: {
        entityType: input.entityType,
        entityId: input.entityId,
        entitySlug: slug,
        reviewerUserId: actor.userId,
        reviewerRole: actor.role,
        decision: input.decision,
        comment: input.comment ?? null,
        versionNumber,
        ragReindexed: false,
      },
    });

    return {
      id: review.id,
      entityType: review.entityType,
      entityId: review.entityId,
      entitySlug: review.entitySlug,
      reviewerRole: review.reviewerRole,
      decision: review.decision,
      comment: review.comment,
      versionNumber: review.versionNumber,
      ragReindexed: review.ragReindexed,
      createdAt: review.createdAt.toISOString(),
    };
  }

  async publishContent(
    actor: { userId: string; role: UserRole },
    input: StudioPublishInput
  ): Promise<StudioPublishResult> {
    let entitySlug = "";
    let currentStatus: ContentStatus = "DRAFT";
    let versionNumber = 1;
    let ragTextEn = "";
    let ragTextHi = "";
    let ragTitleEn = "";
    let ragTitleHi = "";

    if (input.entityType === "LESSON") {
      const row = await this.prisma.lesson.findUnique({ where: { id: input.entityId } });
      if (!row) throw new NotFoundException({ code: "LESSON_NOT_FOUND", message: "Lesson not found." });
      entitySlug = row.slug;
      currentStatus = row.status;
      const t = row.titleI18n as unknown as I18nText;
      const s = row.summaryI18n as unknown as I18nText;
      ragTitleEn = t.en;
      ragTitleHi = t.hi ?? t.en;
      ragTextEn = `${t.en}. ${s.en}`;
      ragTextHi = `${t.hi ?? t.en}. ${s.hi ?? s.en}`;
    } else if (input.entityType === "EXPERIENCE") {
      const row = await this.prisma.experience.findUnique({ where: { id: input.entityId } });
      if (!row) throw new NotFoundException({ code: "EXPERIENCE_NOT_FOUND", message: "Experience not found." });
      entitySlug = row.slug;
      currentStatus = row.status;
      versionNumber = row.currentVersion + 1;
      const t = row.titleI18n as unknown as I18nText;
      const d = row.descriptionI18n as unknown as I18nText;
      ragTitleEn = t.en;
      ragTitleHi = t.hi ?? t.en;
      ragTextEn = `${t.en}. ${d.en}`;
      ragTextHi = `${t.hi ?? t.en}. ${d.hi ?? d.en}`;
    } else {
      const row = await this.prisma.simulation.findUnique({ where: { id: input.entityId } });
      if (!row) throw new NotFoundException({ code: "SIMULATION_NOT_FOUND", message: "Simulation not found." });
      entitySlug = row.slug;
      currentStatus = row.status;
      versionNumber = row.version + 1;
      const t = row.titleI18n as unknown as I18nText;
      const d = row.descriptionI18n as unknown as I18nText;
      ragTitleEn = t.en;
      ragTitleHi = t.hi ?? t.en;
      ragTextEn = `${t.en}. ${d.en}`;
      ragTextHi = `${t.hi ?? t.en}. ${d.hi ?? d.en}`;
    }

    // Enforce SME review gate prior to publish (unless ADMIN explicitly overrides).
    const allowOverride = input.overrideGate && actor.role === "ADMIN";
    if (currentStatus !== "APPROVED" && currentStatus !== "PUBLISHED" && !allowOverride) {
      throw new BadRequestException({
        code: "REVIEW_GATE_BLOCKED",
        message: "SME approval (APPROVED status) is required before publishing content.",
      });
    }

    if (input.entityType === "LESSON") {
      await this.prisma.lesson.update({ where: { id: input.entityId }, data: { status: "PUBLISHED" } });
    } else if (input.entityType === "EXPERIENCE") {
      await this.prisma.experience.update({
        where: { id: input.entityId },
        data: { status: "PUBLISHED", currentVersion: versionNumber },
      });
    } else {
      await this.prisma.simulation.update({
        where: { id: input.entityId },
        data: { status: "PUBLISHED", version: versionNumber },
      });
    }

    // Trigger live pgvector re-indexing for newly published EN/HI content chunks.
    let ragReindexed = false;
    try {
      const sourceType =
        input.entityType === "LESSON"
          ? "LESSON"
          : input.entityType === "EXPERIENCE"
          ? "EXPERIENCE_COMPONENT"
          : "SIMULATION_GUIDE";

      for (const pair of [
        { lang: "en", title: ragTitleEn, text: ragTextEn },
        { lang: "hi", title: ragTitleHi, text: ragTextHi },
      ]) {
        const chunkKey = `studio-${entitySlug}-${pair.lang}-v${versionNumber}`;
        const embeddingLiteral = toPgVectorLiteral(computeLocalEmbedding(`${pair.title} ${pair.text}`, 1536));
        const meta = JSON.stringify({ title: pair.title, experienceSlug: input.entityType === "EXPERIENCE" ? entitySlug : null });
        await this.prisma.$executeRaw`
          INSERT INTO "AIRetrievalChunks" (
            "chunk_key", "source_type", "source_id", "language",
            "approved_version", "chunk_text", "metadata_json", "embedding", "is_active"
          )
          VALUES (
            ${chunkKey}, ${sourceType}::"RetrievalSourceType", ${input.entityId}::uuid,
            ${pair.lang}, ${versionNumber}, ${pair.text}, ${meta}::jsonb, ${embeddingLiteral}::vector, true
          )
          ON CONFLICT ("chunk_key") DO UPDATE SET
            "chunk_text" = EXCLUDED."chunk_text",
            "metadata_json" = EXCLUDED."metadata_json",
            "embedding" = EXCLUDED."embedding",
            "is_active" = true
        `;
      }
      ragReindexed = true;
    } catch {
      ragReindexed = false;
    }

    const review = await this.prisma.contentReview.create({
      data: {
        entityType: input.entityType,
        entityId: input.entityId,
        entitySlug,
        reviewerUserId: actor.userId,
        reviewerRole: actor.role,
        decision: "PUBLISHED",
        comment: input.comment ?? `Published v${versionNumber} via SIMEX AI Studio`,
        versionNumber,
        ragReindexed,
      },
    });

    return {
      entityType: input.entityType,
      entityId: input.entityId,
      entitySlug,
      status: "PUBLISHED",
      versionNumber,
      ragReindexed,
      reviewId: review.id,
    };
  }

  async listReviews(): Promise<StudioReviewRecord[]> {
    const rows = await this.prisma.contentReview.findMany({
      orderBy: { createdAt: "desc" },
      take: 30,
    });
    return rows.map((r) => ({
      id: r.id,
      entityType: r.entityType,
      entityId: r.entityId,
      entitySlug: r.entitySlug,
      reviewerRole: r.reviewerRole,
      decision: r.decision,
      comment: r.comment,
      versionNumber: r.versionNumber,
      ragReindexed: r.ragReindexed,
      createdAt: r.createdAt.toISOString(),
    }));
  }
}
