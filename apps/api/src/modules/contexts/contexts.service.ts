import { ConflictException, ForbiddenException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import type { LearningContextSummary, UserProfileSummary } from "@simex/types";
import type { CreateLearningContextInput, UpdateLearningContextInput } from "@simex/validation";
import { PrismaService } from "../../infrastructure/prisma.service";
import { ProfilesService } from "../profiles/profiles.service";

@Injectable()
export class ContextsService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(ProfilesService) private readonly profilesService: ProfilesService
  ) {}

  async listContexts(userId: string): Promise<LearningContextSummary[]> {
    const profile = await this.profilesService.getProfileSummaryByUserId(userId);
    return profile.contexts;
  }

  async createContext(userId: string, input: CreateLearningContextInput): Promise<LearningContextSummary> {
    const profile = await this.profilesService.getProfileSummaryByUserId(userId);

    const existingDuplicate = await this.prisma.learningContext.findFirst({
      where: {
        learnerProfileId: profile.id,
        contextType: input.contextType,
        label: input.label,
      },
    });
    if (existingDuplicate) {
      throw new ConflictException({
        code: "CONTEXT_ALREADY_EXISTS",
        message: "A learning context with this stage and label already exists.",
      });
    }

    const shouldActivate = input.isDefault || profile.contexts.length === 0;
    const created = await this.prisma.$transaction(async (tx) => {
      if (input.isDefault) {
        await tx.learningContext.updateMany({
          where: { learnerProfileId: profile.id, isDefault: true },
          data: { isDefault: false },
        });
      }

      const row = await tx.learningContext.create({
        data: {
          learnerProfileId: profile.id,
          contextType: input.contextType,
          label: input.label,
          boardOrUniversity: input.boardOrUniversity ?? null,
          gradeOrSemester: input.gradeOrSemester ?? null,
          streamOrRole: input.streamOrRole ?? null,
          preferredLanguage: input.preferredLanguage,
          isDefault: shouldActivate,
        },
      });

      if (shouldActivate) {
        await tx.learnerProfile.update({
          where: { id: profile.id },
          data: {
            activeContextId: row.id,
            preferredLanguage: input.preferredLanguage,
          },
        });
      }
      return row;
    });

    return this.profilesService.mapContextSummary(created);
  }

  private async verifyContextOwnership(userId: string, contextId: string) {
    const context = await this.prisma.learningContext.findUnique({
      where: { id: contextId },
      include: { learnerProfile: { select: { id: true, userId: true } } },
    });

    if (!context) {
      throw new NotFoundException({
        code: "CONTEXT_NOT_FOUND",
        message: "Learning context not found.",
      });
    }
    if (context.learnerProfile.userId !== userId) {
      throw new ForbiddenException({
        code: "CONTEXT_FORBIDDEN",
        message: "You cannot modify another learner's context.",
      });
    }
    return context;
  }

  async updateContext(
    userId: string,
    contextId: string,
    input: UpdateLearningContextInput
  ): Promise<LearningContextSummary> {
    const owned = await this.verifyContextOwnership(userId, contextId);
    const updated = await this.prisma.learningContext.update({
      where: { id: owned.id },
      data: {
        ...(input.contextType !== undefined ? { contextType: input.contextType } : {}),
        ...(input.label !== undefined ? { label: input.label } : {}),
        ...(input.boardOrUniversity !== undefined ? { boardOrUniversity: input.boardOrUniversity } : {}),
        ...(input.gradeOrSemester !== undefined ? { gradeOrSemester: input.gradeOrSemester } : {}),
        ...(input.streamOrRole !== undefined ? { streamOrRole: input.streamOrRole } : {}),
        ...(input.preferredLanguage !== undefined ? { preferredLanguage: input.preferredLanguage } : {}),
        ...(input.isDefault !== undefined ? { isDefault: input.isDefault } : {}),
      },
    });
    return this.profilesService.mapContextSummary(updated);
  }

  async activateContext(userId: string, contextId: string): Promise<UserProfileSummary> {
    const owned = await this.verifyContextOwnership(userId, contextId);
    await this.prisma.$transaction(async (tx) => {
      await tx.learningContext.updateMany({
        where: { learnerProfileId: owned.learnerProfileId, isDefault: true },
        data: { isDefault: false },
      });
      await tx.learningContext.update({
        where: { id: owned.id },
        data: { isDefault: true },
      });
      await tx.learnerProfile.update({
        where: { id: owned.learnerProfileId },
        data: {
          activeContextId: owned.id,
          preferredLanguage: owned.preferredLanguage,
        },
      });
    });

    return this.profilesService.getProfileSummaryByUserId(userId);
  }
}
