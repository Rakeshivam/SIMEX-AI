import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import {
  resolveWaveStatus,
  type ConsentRecordSummary,
  type LanguageCode,
  type LearningContextSummary,
  type UserProfileSummary,
} from "@simex/types";
import type { UpdateProfileInput } from "@simex/validation";
import { PrismaService } from "../../infrastructure/prisma.service";

export function evaluateMinorStatus(
  dateOfBirthYear: number | null,
  consents: Array<{ consentType: string; granted: boolean; revokedAt: Date | null }>
): { isMinor: boolean; requiresGuardianConsent: boolean } {
  if (!dateOfBirthYear) {
    return { isMinor: false, requiresGuardianConsent: false };
  }
  const age = new Date().getFullYear() - dateOfBirthYear;
  const isMinor = age < 18;
  if (!isMinor) {
    return { isMinor: false, requiresGuardianConsent: false };
  }
  const hasGuardian = consents.some(
    (c) => c.consentType === "MINOR_GUARDIAN" && c.granted && c.revokedAt === null
  );
  return { isMinor: true, requiresGuardianConsent: !hasGuardian };
}

@Injectable()
export class ProfilesService {
  constructor(@Inject(PrismaService) private readonly prisma: PrismaService) {}

  mapContextSummary(ctx: {
    id: string;
    contextType: LearningContextSummary["contextType"];
    label: string;
    boardOrUniversity: string | null;
    gradeOrSemester: string | null;
    streamOrRole: string | null;
    preferredLanguage: string;
    isDefault: boolean;
  }): LearningContextSummary {
    return {
      id: ctx.id,
      contextType: ctx.contextType,
      label: ctx.label,
      boardOrUniversity: ctx.boardOrUniversity,
      gradeOrSemester: ctx.gradeOrSemester,
      streamOrRole: ctx.streamOrRole,
      preferredLanguage: (ctx.preferredLanguage === "hi" ? "hi" : "en") as LanguageCode,
      isDefault: ctx.isDefault,
      waveStatus: resolveWaveStatus(ctx.contextType),
    };
  }

  async getProfileSummaryByUserId(userId: string): Promise<UserProfileSummary> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        learnerProfiles: {
          include: {
            contexts: { orderBy: { createdAt: "asc" } },
            activeContext: true,
          },
          orderBy: { createdAt: "asc" },
          take: 1,
        },
        consents: { orderBy: { grantedAt: "desc" } },
      },
    });

    if (!user || user.deletedAt) {
      throw new NotFoundException({ code: "USER_NOT_FOUND", message: "Learner account not found." });
    }

    let profile = user.learnerProfiles[0];
    if (!profile) {
      profile = await this.prisma.learnerProfile.create({
        data: {
          userId: user.id,
          displayName: user.email?.split("@")[0] ?? "SIMEX Learner",
          preferredLanguage: "en",
        },
        include: { contexts: true, activeContext: true },
      });
    }

    // Deduplicate latest consent state per ConsentType
    const seenTypes = new Set<string>();
    const latestConsents: ConsentRecordSummary[] = [];
    for (const c of user.consents) {
      if (seenTypes.has(c.consentType)) continue;
      seenTypes.add(c.consentType);
      latestConsents.push({
        consentType: c.consentType,
        version: c.version,
        granted: c.granted && c.revokedAt === null,
        grantedAt: c.grantedAt.toISOString(),
        revokedAt: c.revokedAt ? c.revokedAt.toISOString() : null,
      });
    }

    const minorFlags = evaluateMinorStatus(user.dateOfBirthYear, user.consents);
    const mappedContexts = profile.contexts.map((ctx) => this.mapContextSummary(ctx));
    const activeContext = profile.activeContext
      ? this.mapContextSummary(profile.activeContext)
      : (mappedContexts[0] ?? null);

    return {
      id: profile.id,
      userId: user.id,
      email: user.email,
      phoneE164: user.phoneE164,
      role: user.role,
      displayName: profile.displayName,
      preferredLanguage: (profile.preferredLanguage === "hi" ? "hi" : "en") as LanguageCode,
      dailyGoalMinutes: profile.dailyGoalMinutes,
      streakCount: profile.streakCount,
      dateOfBirthYear: user.dateOfBirthYear,
      isMinor: minorFlags.isMinor,
      requiresGuardianConsent: minorFlags.requiresGuardianConsent,
      activeContext,
      contexts: mappedContexts,
      consents: latestConsents,
      // Sprint 11 billing ledger resolves paid tiers server-side; Wave 1 defaults safely to FREE
      tier: "FREE",
    };
  }

  async updateMyProfile(userId: string, input: UpdateProfileInput): Promise<UserProfileSummary> {
    const existing = await this.getProfileSummaryByUserId(userId);
    await this.prisma.learnerProfile.update({
      where: { id: existing.id },
      data: {
        ...(input.displayName !== undefined ? { displayName: input.displayName } : {}),
        ...(input.preferredLanguage !== undefined ? { preferredLanguage: input.preferredLanguage } : {}),
        ...(input.dailyGoalMinutes !== undefined ? { dailyGoalMinutes: input.dailyGoalMinutes } : {}),
      },
    });
    return this.getProfileSummaryByUserId(userId);
  }
}
