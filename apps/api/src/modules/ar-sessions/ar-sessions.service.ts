import { ForbiddenException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import type { ArSessionView } from "@simex/types";
import type { CompleteArSessionInput, CreateArSessionInput } from "@simex/validation";
import { PrismaService } from "../../infrastructure/prisma.service";
import { CatalogService } from "../catalog/catalog.service";

function mapArSession(row: {
  id: string;
  experienceSlug: string;
  platform: "ANDROID" | "IOS" | "WEB_HANDOFF";
  deviceTier: "LOW" | "MEDIUM" | "HIGH" | "AR_OPTIMIZED";
  arSupported: boolean;
  fallbackTo3d: boolean;
  outcome: "ACTIVE" | "COMPLETED" | "FALLBACK_3D" | "PERMISSION_DENIED" | "UNSUPPORTED" | "ERROR";
  planesDetected: number;
  componentsSelectedCount: number;
  durationSeconds: number;
  trackingFailureReasons: string[];
  startedAt: Date;
  endedAt: Date | null;
}): ArSessionView {
  return {
    id: row.id,
    experienceSlug: row.experienceSlug,
    platform: row.platform,
    deviceTier: row.deviceTier === "AR_OPTIMIZED" ? "LOW" : row.deviceTier,
    arSupported: row.arSupported,
    fallbackTo3d: row.fallbackTo3d,
    outcome: row.outcome,
    planesDetected: row.planesDetected,
    componentsSelectedCount: row.componentsSelectedCount,
    durationSeconds: row.durationSeconds,
    trackingFailureReasons: row.trackingFailureReasons,
    startedAt: row.startedAt.toISOString(),
    endedAt: row.endedAt ? row.endedAt.toISOString() : null,
  };
}

@Injectable()
export class ArSessionsService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(CatalogService) private readonly catalogService: CatalogService
  ) {}

  async createSession(userId: string, input: CreateArSessionInput): Promise<ArSessionView> {
    const scope = await this.catalogService.resolveScope(userId);
    if (!scope.learnerProfileId) {
      throw new NotFoundException({ code: "PROFILE_NOT_FOUND", message: "Learner profile missing." });
    }

    const row = await this.prisma.arSession.create({
      data: {
        learnerProfileId: scope.learnerProfileId,
        experienceSlug: input.experienceSlug,
        platform: input.platform,
        deviceTier: input.deviceTier,
        arSupported: input.arSupported,
        fallbackTo3d: input.fallbackTo3d,
        outcome: input.outcome,
        trackingFailureReasons: input.trackingFailureReasons ?? [],
        endedAt: input.outcome === "ACTIVE" ? null : new Date(),
      },
    });
    return mapArSession(row);
  }

  async completeSession(
    userId: string,
    sessionId: string,
    input: CompleteArSessionInput
  ): Promise<ArSessionView> {
    const scope = await this.catalogService.resolveScope(userId);
    const existing = await this.prisma.arSession.findUnique({ where: { id: sessionId } });
    if (!existing) {
      throw new NotFoundException({ code: "AR_SESSION_NOT_FOUND", message: "AR session not found." });
    }
    if (existing.learnerProfileId !== scope.learnerProfileId) {
      throw new ForbiddenException({ code: "FORBIDDEN", message: "Cannot modify another learner's AR session." });
    }

    const updated = await this.prisma.arSession.update({
      where: { id: sessionId },
      data: {
        outcome: input.outcome,
        fallbackTo3d: input.fallbackTo3d ?? input.outcome === "FALLBACK_3D",
        planesDetected: input.planesDetected,
        componentsSelectedCount: input.componentsSelectedCount,
        durationSeconds: input.durationSeconds,
        trackingFailureReasons: input.trackingFailureReasons ?? existing.trackingFailureReasons,
        endedAt: new Date(),
      },
    });
    return mapArSession(updated);
  }

  async listMySessions(userId: string): Promise<ArSessionView[]> {
    const scope = await this.catalogService.resolveScope(userId);
    if (!scope.learnerProfileId) return [];

    const rows = await this.prisma.arSession.findMany({
      where: { learnerProfileId: scope.learnerProfileId },
      orderBy: { startedAt: "desc" },
      take: 20,
    });
    return rows.map(mapArSession);
  }
}
