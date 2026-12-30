import { Inject, Injectable } from "@nestjs/common";
import type { AiToolTrace, LanguageCode, LearningContextType } from "@simex/types";
import { pickI18n } from "../catalog/catalog.mapper";
import { PrismaService } from "../../infrastructure/prisma.service";
import { AiRagService, type RetrievedChunkResult } from "./ai-rag.service";

export interface AssembledAiToolContext {
  lessonTitle: string | null;
  selectedComponent: {
    componentId: string;
    title: string;
    summary: string;
  } | null;
  experimentState: {
    simulationSlug: string;
    inputs: Record<string, number | string | boolean>;
    computedOutputs: Record<string, number | string>;
  } | null;
  retrievedChunks: RetrievedChunkResult[];
  traces: AiToolTrace[];
}

@Injectable()
export class AiToolsService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(AiRagService) private readonly ragService: AiRagService
  ) {}

  async runContextTools(opts: {
    query: string;
    language: LanguageCode;
    contextType: LearningContextType;
    lessonId?: string | null;
    experienceSlug?: string | null;
    selectedComponentId?: string | null;
    experimentState?: {
      simulationSlug: string;
      inputs: Record<string, number | string | boolean>;
      computedOutputs: Record<string, number | string>;
    } | null;
  }): Promise<AssembledAiToolContext> {
    const traces: AiToolTrace[] = [];
    let lessonTitle: string | null = null;
    let resolvedExpSlug = opts.experienceSlug ?? null;

    // Tool 1: get_lesson_context (read-only)
    if (opts.lessonId) {
      const lesson = await this.prisma.lesson
        .findFirst({
          where: { id: opts.lessonId, status: "PUBLISHED" },
          select: { titleI18n: true, experienceSlug: true },
        })
        .catch(() => null);
      if (lesson) {
        lessonTitle = pickI18n(lesson.titleI18n, opts.language);
        if (!resolvedExpSlug && lesson.experienceSlug) resolvedExpSlug = lesson.experienceSlug;
        traces.push({
          toolName: "get_lesson_context",
          summary: `Loaded lesson "${lessonTitle}" (${opts.contextType}, ${opts.language})`,
        });
      }
    }

    // Tool 2: get_selected_object (canonical bilingual 3D/AR component metadata)
    let selectedComponent: AssembledAiToolContext["selectedComponent"] = null;
    if (resolvedExpSlug && opts.selectedComponentId) {
      const exp = await this.prisma.experience
        .findFirst({
          where: { slug: resolvedExpSlug, status: "PUBLISHED" },
          select: { componentAnnotationsI18n: true },
        })
        .catch(() => null);
      const rawList = Array.isArray(exp?.componentAnnotationsI18n) ? exp.componentAnnotationsI18n : [];
      const found = rawList.find(
        (item) =>
          typeof item === "object" &&
          item !== null &&
          (item as Record<string, unknown>).componentId === opts.selectedComponentId
      ) as Record<string, unknown> | undefined;

      if (found) {
        selectedComponent = {
          componentId: opts.selectedComponentId,
          title: pickI18n(found.titleI18n, opts.language),
          summary: pickI18n(found.summaryI18n, opts.language),
        };
        traces.push({
          toolName: "get_selected_object",
          summary: `Inspected ${resolvedExpSlug} → ${selectedComponent.title}`,
        });
      }
    }

    // Tool 3: get_experiment_state (strictly read-only validated readings)
    if (opts.experimentState) {
      traces.push({
        toolName: "get_experiment_state",
        summary: `Read validated outputs for ${opts.experimentState.simulationSlug}`,
      });
    }

    // Tool 4: get_related_content (approved pgvector cosine search)
    const ragQuery = [
      opts.query,
      selectedComponent?.title ?? "",
      lessonTitle ?? "",
      resolvedExpSlug ?? "",
    ]
      .filter(Boolean)
      .join(" ");

    const retrievedChunks = await this.ragService.searchApprovedChunks({
      query: ragQuery,
      language: opts.language,
      contextType: opts.contextType,
      experienceSlug: resolvedExpSlug,
      componentId: opts.selectedComponentId,
      limit: 4,
    });
    traces.push({
      toolName: "get_related_content",
      summary: `Retrieved ${retrievedChunks.length} approved pgvector chunks (${opts.language})`,
    });

    return {
      lessonTitle,
      selectedComponent,
      experimentState: opts.experimentState ?? null,
      retrievedChunks,
      traces,
    };
  }
}
