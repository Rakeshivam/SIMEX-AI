import { BadRequestException, ForbiddenException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import type {
  AiChatResponse,
  AiCitation,
  AiConversationDetailResponse,
  AiConversationSummary,
  AiMessageView,
  AiPracticeResponse,
  AiQuotaStatus,
  AiStreamEvent,
  AiToolTrace,
  ImageDoubtResponse,
  LanguageCode,
  VoiceTutorResponse,
} from "@simex/types";
import type {
  AiPracticeRequestInput,
  CreateAiConversationInput,
  ImageDoubtRequestInput,
  SendAiMessageInput,
  VoiceTutorRequestInput,
} from "@simex/validation";
import { PrismaService } from "../../infrastructure/prisma.service";
import { CatalogService } from "../catalog/catalog.service";
import { validateAndStripImageBase64 } from "./ai-media-safety.util";
import { AiQuotaService } from "./ai-quota.service";
import { AiSafetyService } from "./ai-safety.service";
import { AiToolsService } from "./ai-tools.service";
import { MockLlmGateway } from "./llm-gateway";

function mapMessage(row: {
  id: string;
  conversationId: string;
  role: "USER" | "ASSISTANT" | "TOOL";
  content: string;
  modelProvider: string;
  modelId: string;
  modelTier: "FAST" | "REASONING" | "VISION";
  citationsJson: unknown;
  toolCallsJson: unknown;
  promptTokens: number;
  completionTokens: number;
  latencyMs: number;
  safetyFlagged: boolean;
  createdAt: Date;
}): AiMessageView {
  return {
    id: row.id,
    conversationId: row.conversationId,
    role: row.role,
    content: row.content,
    modelProvider: row.modelProvider,
    modelId: row.modelId,
    modelTier: row.modelTier,
    citations: Array.isArray(row.citationsJson) ? (row.citationsJson as AiCitation[]) : [],
    toolCalls: Array.isArray(row.toolCallsJson) ? (row.toolCallsJson as AiToolTrace[]) : [],
    promptTokens: row.promptTokens,
    completionTokens: row.completionTokens,
    latencyMs: row.latencyMs,
    safetyFlagged: row.safetyFlagged,
    createdAt: row.createdAt.toISOString(),
  };
}

@Injectable()
export class AiService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(CatalogService) private readonly catalogService: CatalogService,
    @Inject(AiQuotaService) private readonly quotaService: AiQuotaService,
    @Inject(AiSafetyService) private readonly safetyService: AiSafetyService,
    @Inject(AiToolsService) private readonly toolsService: AiToolsService,
    @Inject(MockLlmGateway) private readonly llmGateway: MockLlmGateway
  ) {}

  getQuota(userId: string): Promise<AiQuotaStatus> {
    return this.quotaService.getStatus(userId);
  }

  async listConversations(userId: string, limit = 20): Promise<AiConversationSummary[]> {
    const scope = await this.catalogService.resolveScope(userId);
    if (!scope.learnerProfileId) return [];

    const rows = await this.prisma.aIConversation.findMany({
      where: { learnerProfileId: scope.learnerProfileId },
      orderBy: { updatedAt: "desc" },
      take: limit,
      include: { _count: { select: { messages: true } } },
    });

    return rows.map((row) => ({
      id: row.id,
      title: row.title,
      language: (row.language === "hi" ? "hi" : "en") as LanguageCode,
      lessonId: row.lessonId,
      experienceSlug: row.experienceSlug,
      lastComponentId: row.lastComponentId,
      messageCount: row._count.messages,
      updatedAt: row.updatedAt.toISOString(),
    }));
  }

  async createConversation(
    userId: string,
    input: CreateAiConversationInput,
    contextIdHeader?: string
  ): Promise<AiConversationDetailResponse> {
    const scope = await this.catalogService.resolveScope(userId, input.language, undefined, contextIdHeader);
    if (!scope.learnerProfileId) {
      throw new NotFoundException({ code: "PROFILE_NOT_FOUND", message: "Learner profile not found." });
    }

    const title =
      input.title ??
      (input.experienceSlug
        ? `${input.experienceSlug} · AI Study`
        : scope.language === "hi"
        ? "नई विज्ञान बातचीत"
        : "New Science Chat");

    const created = await this.prisma.aIConversation.create({
      data: {
        learnerProfileId: scope.learnerProfileId,
        contextId: contextIdHeader ?? null,
        lessonId: input.lessonId ?? null,
        experienceSlug: input.experienceSlug ?? null,
        lastComponentId: input.selectedComponentId ?? null,
        title,
        language: scope.language,
      },
    });

    const quota = await this.quotaService.getStatus(userId);
    return {
      id: created.id,
      title: created.title,
      language: (created.language === "hi" ? "hi" : "en") as LanguageCode,
      lessonId: created.lessonId,
      experienceSlug: created.experienceSlug,
      lastComponentId: created.lastComponentId,
      messageCount: 0,
      updatedAt: created.updatedAt.toISOString(),
      messages: [],
      quota,
    };
  }

  private async ensureOwnedConversation(userId: string, conversationId: string) {
    const scope = await this.catalogService.resolveScope(userId);
    const conv = await this.prisma.aIConversation.findUnique({
      where: { id: conversationId },
      include: { messages: { orderBy: { createdAt: "asc" } } },
    });
    if (!conv) {
      throw new NotFoundException({ code: "CONVERSATION_NOT_FOUND", message: "Conversation not found." });
    }
    if (conv.learnerProfileId !== scope.learnerProfileId) {
      throw new ForbiddenException({ code: "FORBIDDEN", message: "Cannot access another learner's chat." });
    }
    return { conv, scope };
  }

  async getConversation(userId: string, conversationId: string): Promise<AiConversationDetailResponse> {
    const { conv } = await this.ensureOwnedConversation(userId, conversationId);
    const quota = await this.quotaService.getStatus(userId);

    return {
      id: conv.id,
      title: conv.title,
      language: (conv.language === "hi" ? "hi" : "en") as LanguageCode,
      lessonId: conv.lessonId,
      experienceSlug: conv.experienceSlug,
      lastComponentId: conv.lastComponentId,
      messageCount: conv.messages.length,
      updatedAt: conv.updatedAt.toISOString(),
      messages: conv.messages.map(mapMessage),
      quota,
    };
  }

  async sendMessage(
    userId: string,
    conversationId: string,
    input: SendAiMessageInput
  ): Promise<AiChatResponse> {
    const start = Date.now();
    const { conv, scope } = await this.ensureOwnedConversation(userId, conversationId);
    const language = (input.language ?? (conv.language === "hi" ? "hi" : "en")) as LanguageCode;
    const contextType = scope.contextType ?? "SCHOOL";

    const quota = await this.quotaService.consume(userId);
    const safety = this.safetyService.inspectInput(input.content, { contextType, language });

    const userMsg = await this.prisma.aIMessage.create({
      data: {
        conversationId: conv.id,
        role: "USER",
        content: safety.sanitizedText,
        modelProvider: this.llmGateway.providerId,
        modelId: "learner-input",
        modelTier: "FAST",
        safetyFlagged: safety.flagged,
      },
    });

    if (!safety.allowed) {
      const assistantRefusal = await this.prisma.aIMessage.create({
        data: {
          conversationId: conv.id,
          role: "ASSISTANT",
          content: safety.refusalMessage ?? "Request outside educational scope.",
          modelProvider: this.llmGateway.providerId,
          modelId: "simex-safety-guard",
          modelTier: "FAST",
          citationsJson: [],
          toolCallsJson: [],
          promptTokens: 0,
          completionTokens: 16,
          latencyMs: Date.now() - start,
          safetyFlagged: true,
        },
      });
      await this.prisma.aIConversation.update({
        where: { id: conv.id },
        data: { updatedAt: new Date() },
      });
      return {
        conversationId: conv.id,
        userMessage: mapMessage(userMsg),
        assistantMessage: mapMessage(assistantRefusal),
        quota,
      };
    }

    const toolCtx = await this.toolsService.runContextTools({
      query: safety.sanitizedText,
      language,
      contextType,
      lessonId: input.lessonId ?? conv.lessonId,
      experienceSlug: input.experienceSlug ?? conv.experienceSlug,
      selectedComponentId: input.selectedComponentId ?? conv.lastComponentId,
      experimentState: input.experimentState ?? null,
    });

    const output = await this.llmGateway.generateAnswer({
      userQuestion: safety.sanitizedText,
      language,
      contextType,
      lessonTitle: toolCtx.lessonTitle,
      selectedComponent: toolCtx.selectedComponent,
      experimentState: toolCtx.experimentState,
      retrievedChunks: toolCtx.retrievedChunks,
      modelTier: contextType === "COLLEGE" ? "REASONING" : "FAST",
    });

    const citations = toolCtx.retrievedChunks.map((c) => c.citation);
    const assistantMsg = await this.prisma.aIMessage.create({
      data: {
        conversationId: conv.id,
        role: "ASSISTANT",
        content: output.text,
        modelProvider: output.provider,
        modelId: output.modelId,
        modelTier: contextType === "COLLEGE" ? "REASONING" : "FAST",
        citationsJson: citations as object,
        toolCallsJson: toolCtx.traces as object,
        promptTokens: output.promptTokens,
        completionTokens: output.completionTokens,
        latencyMs: Date.now() - start,
        safetyFlagged: false,
      },
    });

    await this.prisma.aIConversation.update({
      where: { id: conv.id },
      data: {
        experienceSlug: input.experienceSlug ?? conv.experienceSlug,
        lastComponentId: input.selectedComponentId ?? conv.lastComponentId,
        language,
        updatedAt: new Date(),
      },
    });

    return {
      conversationId: conv.id,
      userMessage: mapMessage(userMsg),
      assistantMessage: mapMessage(assistantMsg),
      quota,
    };
  }

  async *streamMessage(
    userId: string,
    conversationId: string,
    input: SendAiMessageInput
  ): AsyncIterable<AiStreamEvent> {
    const start = Date.now();
    const { conv, scope } = await this.ensureOwnedConversation(userId, conversationId);
    const language = (input.language ?? (conv.language === "hi" ? "hi" : "en")) as LanguageCode;
    const contextType = scope.contextType ?? "SCHOOL";

    const quota = await this.quotaService.consume(userId);
    const safety = this.safetyService.inspectInput(input.content, { contextType, language });

    yield {
      type: "meta",
      conversationId: conv.id,
      provider: this.llmGateway.providerId,
      modelId: "simex-local-rag-v1",
    };

    await this.prisma.aIMessage.create({
      data: {
        conversationId: conv.id,
        role: "USER",
        content: safety.sanitizedText,
        modelProvider: this.llmGateway.providerId,
        modelId: "learner-input",
        modelTier: "FAST",
        safetyFlagged: safety.flagged,
      },
    });

    if (!safety.allowed) {
      const text = safety.refusalMessage ?? "Request outside educational scope.";
      yield { type: "token", text };
      const refusal = await this.prisma.aIMessage.create({
        data: {
          conversationId: conv.id,
          role: "ASSISTANT",
          content: text,
          modelProvider: this.llmGateway.providerId,
          modelId: "simex-safety-guard",
          modelTier: "FAST",
          citationsJson: [],
          toolCallsJson: [],
          promptTokens: 0,
          completionTokens: Math.ceil(text.length / 4),
          latencyMs: Date.now() - start,
          safetyFlagged: true,
        },
      });
      yield { type: "done", message: mapMessage(refusal), quota };
      return;
    }

    const toolCtx = await this.toolsService.runContextTools({
      query: safety.sanitizedText,
      language,
      contextType,
      lessonId: input.lessonId ?? conv.lessonId,
      experienceSlug: input.experienceSlug ?? conv.experienceSlug,
      selectedComponentId: input.selectedComponentId ?? conv.lastComponentId,
      experimentState: input.experimentState ?? null,
    });

    for (const trace of toolCtx.traces) {
      yield { type: "tool", trace };
    }

    const citations = toolCtx.retrievedChunks.map((c) => c.citation);
    yield { type: "citation", citations };

    let fullText = "";
    let usedModelId = "simex-local-rag-v1";
    for await (const piece of this.llmGateway.streamAnswer({
      userQuestion: safety.sanitizedText,
      language,
      contextType,
      lessonTitle: toolCtx.lessonTitle,
      selectedComponent: toolCtx.selectedComponent,
      experimentState: toolCtx.experimentState,
      retrievedChunks: toolCtx.retrievedChunks,
      modelTier: contextType === "COLLEGE" ? "REASONING" : "FAST",
    })) {
      fullText += piece.token;
      usedModelId = piece.modelId;
      yield { type: "token", text: piece.token };
    }

    const assistantMsg = await this.prisma.aIMessage.create({
      data: {
        conversationId: conv.id,
        role: "ASSISTANT",
        content: fullText,
        modelProvider: this.llmGateway.providerId,
        modelId: usedModelId,
        modelTier: contextType === "COLLEGE" ? "REASONING" : "FAST",
        citationsJson: citations as object,
        toolCallsJson: toolCtx.traces as object,
        promptTokens: Math.max(24, Math.ceil(safety.sanitizedText.length / 4)),
        completionTokens: Math.max(16, Math.ceil(fullText.length / 4)),
        latencyMs: Date.now() - start,
        safetyFlagged: false,
      },
    });

    await this.prisma.aIConversation.update({
      where: { id: conv.id },
      data: {
        experienceSlug: input.experienceSlug ?? conv.experienceSlug,
        lastComponentId: input.selectedComponentId ?? conv.lastComponentId,
        language,
        updatedAt: new Date(),
      },
    });

    yield { type: "done", message: mapMessage(assistantMsg), quota };
  }

  async generatePracticeQuestions(
    userId: string,
    input: AiPracticeRequestInput
  ): Promise<AiPracticeResponse> {
    const scope = await this.catalogService.resolveScope(userId, input.language);
    const contextType = scope.contextType ?? "SCHOOL";
    const toolCtx = await this.toolsService.runContextTools({
      query: input.topic ?? input.selectedComponentId ?? input.experienceSlug ?? "core science",
      language: scope.language,
      contextType,
      experienceSlug: input.experienceSlug ?? null,
      selectedComponentId: input.selectedComponentId ?? null,
    });

    const questions = await this.llmGateway.generatePractice(
      {
        userQuestion: input.topic ?? "practice quiz",
        language: scope.language,
        contextType,
        selectedComponent: toolCtx.selectedComponent,
        retrievedChunks: toolCtx.retrievedChunks,
        modelTier: "FAST",
      },
      input.count
    );

    return {
      sourceLabel: "AI-Generated Practice",
      provider: this.llmGateway.providerId,
      citations: toolCtx.retrievedChunks.map((c) => c.citation),
      questions,
    };
  }

  async handleVoiceTurn(userId: string, input: VoiceTutorRequestInput): Promise<VoiceTutorResponse> {
    const scope = await this.catalogService.resolveScope(userId, input.language);
    const contextType = scope.contextType ?? "SCHOOL";
    const quota = await this.quotaService.consume(userId);
    const safety = this.safetyService.inspectInput(input.transcript, {
      contextType,
      language: scope.language,
    });

    if (!safety.allowed) {
      return {
        provider: this.llmGateway.providerId,
        transcript: safety.sanitizedText,
        replyText: safety.refusalMessage ?? "Request outside educational scope.",
        language: scope.language,
        citations: [],
        toolCalls: [],
        safetyFlagged: true,
        quota,
      };
    }

    const toolCtx = await this.toolsService.runContextTools({
      query: safety.sanitizedText,
      language: scope.language,
      contextType,
      experienceSlug: input.experienceSlug ?? null,
      selectedComponentId: input.selectedComponentId ?? null,
    });

    const out = await this.llmGateway.generateAnswer({
      userQuestion: safety.sanitizedText,
      language: scope.language,
      contextType,
      selectedComponent: toolCtx.selectedComponent,
      retrievedChunks: toolCtx.retrievedChunks,
      modelTier: "FAST",
    });

    // Keep voice replies concise (max 3 spoken sentences) for smooth EN/HI TTS delivery
    const spokenReply = out.text
      .split(/(?<=[.!?।])\s+/)
      .filter(Boolean)
      .slice(0, 3)
      .join(" ");

    return {
      provider: out.provider,
      transcript: safety.sanitizedText,
      replyText: spokenReply || out.text,
      language: scope.language,
      citations: toolCtx.retrievedChunks.map((c) => c.citation),
      toolCalls: toolCtx.traces,
      safetyFlagged: false,
      quota,
    };
  }

  async handleImageDoubt(userId: string, input: ImageDoubtRequestInput): Promise<ImageDoubtResponse> {
    const scope = await this.catalogService.resolveScope(userId, input.language);
    const contextType = scope.contextType ?? "SCHOOL";

    let validated;
    try {
      validated = validateAndStripImageBase64(input.imageBase64);
    } catch (err) {
      throw new BadRequestException({
        code: "INVALID_IMAGE_UPLOAD",
        message: err instanceof Error ? err.message : "Invalid image upload.",
      });
    }

    const quota = await this.quotaService.consume(userId);
    const questionText =
      input.question ??
      (scope.language === "hi"
        ? "इस पाठ्यपुस्तक आरेख या समीकरण को समझाइए।"
        : "Explain this textbook diagram or equation step by step.");

    const safety = this.safetyService.inspectInput(questionText, {
      contextType,
      language: scope.language,
    });

    const privacyNotice =
      scope.language === "hi"
        ? "गोपनीयता जांच पूर्ण: मेटाडेटा हटा दिया गया है। कृपया पहचान योग्य चेहरों या निजी जानकारी वाली तस्वीर अपलोड न करें।"
        : "Privacy check passed: metadata stripped automatically. Do not upload photos containing identifiable faces or private IDs.";

    if (!safety.allowed) {
      return {
        provider: this.llmGateway.providerId,
        mimeType: validated.mimeType,
        byteSize: validated.byteSize,
        exifStripped: validated.exifStripped,
        privacyNotice,
        analysisText: safety.refusalMessage ?? "Request outside educational scope.",
        citations: [],
        safetyFlagged: true,
        quota,
      };
    }

    const toolCtx = await this.toolsService.runContextTools({
      query: safety.sanitizedText,
      language: scope.language,
      contextType,
      experienceSlug: input.experienceSlug ?? null,
      selectedComponentId: input.selectedComponentId ?? null,
    });

    const out = await this.llmGateway.generateAnswer({
      userQuestion: safety.sanitizedText,
      language: scope.language,
      contextType,
      selectedComponent: toolCtx.selectedComponent,
      retrievedChunks: toolCtx.retrievedChunks,
      modelTier: "VISION",
    });

    const visionPrefix =
      scope.language === "hi"
        ? `स्थानीय विज़न परीक्षण (${validated.mimeType}, ${(validated.byteSize / 1024).toFixed(1)} KB, EXIF हटाया गया):\n`
        : `Local Vision Dev Preview (${validated.mimeType}, ${(validated.byteSize / 1024).toFixed(1)} KB, EXIF stripped):\n`;

    return {
      provider: out.provider,
      mimeType: validated.mimeType,
      byteSize: validated.byteSize,
      exifStripped: validated.exifStripped,
      privacyNotice,
      analysisText: `${visionPrefix}${out.text}`,
      citations: toolCtx.retrievedChunks.map((c) => c.citation),
      safetyFlagged: false,
      quota,
    };
  }
}
