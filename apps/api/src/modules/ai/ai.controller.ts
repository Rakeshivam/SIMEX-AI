import { Body, Controller, Get, Headers, Inject, Param, Post, Query, Res, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import type { Response } from "express";
import {
  type AiPracticeRequestInput,
  type CreateAiConversationInput,
  type ImageDoubtRequestInput,
  type SendAiMessageInput,
  type VoiceTutorRequestInput,
  aiPracticeRequestSchema,
  createAiConversationSchema,
  imageDoubtRequestSchema,
  listAiConversationsQuerySchema,
  sendAiMessageSchema,
  uuidSchema,
  voiceTutorRequestSchema,
} from "@simex/validation";
import { CurrentAuth, type RequestAuthContext } from "../../common/decorators/auth.decorators";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { AiService } from "./ai.service";

@ApiTags("ai")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("ai")
export class AiController {
  constructor(@Inject(AiService) private readonly aiService: AiService) {}

  @Get("quota")
  @ApiOperation({ summary: "Check learner daily AI Tutor quota and active provider mode" })
  getQuota(@CurrentAuth() auth: RequestAuthContext) {
    return this.aiService.getQuota(auth.userId);
  }

  @Get("conversations")
  @ApiOperation({ summary: "List authenticated learner AI Tutor conversations" })
  listConversations(
    @CurrentAuth() auth: RequestAuthContext,
    @Query(new ZodValidationPipe(listAiConversationsQuerySchema)) query: { limit: number }
  ) {
    return this.aiService.listConversations(auth.userId, query.limit);
  }

  @Post("conversations")
  @ApiOperation({ summary: "Create a context-linked AI Tutor conversation" })
  createConversation(
    @CurrentAuth() auth: RequestAuthContext,
    @Headers("x-learning-context-id") contextIdHeader: string | undefined,
    @Body(new ZodValidationPipe(createAiConversationSchema)) body: CreateAiConversationInput
  ) {
    return this.aiService.createConversation(auth.userId, body, contextIdHeader);
  }

  @Get("conversations/:id")
  @ApiOperation({ summary: "Get AI conversation messages, citations, and tool traces" })
  getConversation(
    @CurrentAuth() auth: RequestAuthContext,
    @Param("id", new ZodValidationPipe(uuidSchema)) id: string
  ) {
    return this.aiService.getConversation(auth.userId, id);
  }

  @Post("conversations/:id/messages")
  @ApiOperation({ summary: "Send a grounded AI Tutor message (non-streaming JSON)" })
  sendMessage(
    @CurrentAuth() auth: RequestAuthContext,
    @Param("id", new ZodValidationPipe(uuidSchema)) id: string,
    @Body(new ZodValidationPipe(sendAiMessageSchema)) body: SendAiMessageInput
  ) {
    return this.aiService.sendMessage(auth.userId, id, body);
  }

  @Post("conversations/:id/stream")
  @ApiOperation({ summary: "Stream grounded AI Tutor answer via Server-Sent Events (SSE)" })
  async streamMessage(
    @CurrentAuth() auth: RequestAuthContext,
    @Param("id", new ZodValidationPipe(uuidSchema)) id: string,
    @Body(new ZodValidationPipe(sendAiMessageSchema)) body: SendAiMessageInput,
    @Res() res: Response
  ) {
    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders?.();

    try {
      for await (const event of this.aiService.streamMessage(auth.userId, id, body)) {
        res.write(`data: ${JSON.stringify(event)}\n\n`);
      }
      res.write("data: [DONE]\n\n");
    } catch (err) {
      const message = err instanceof Error ? err.message : "AI streaming error";
      const code =
        typeof err === "object" && err !== null && "response" in err
          ? String(((err as { response?: { code?: string } }).response?.code) ?? "AI_ERROR")
          : "AI_ERROR";
      res.write(`data: ${JSON.stringify({ type: "error", code, message })}\n\n`);
    } finally {
      res.end();
    }
  }

  @Post("practice")
  @ApiOperation({ summary: "Generate formative AI-labeled practice questions grounded in active 3D object" })
  generatePractice(
    @CurrentAuth() auth: RequestAuthContext,
    @Body(new ZodValidationPipe(aiPracticeRequestSchema)) body: AiPracticeRequestInput
  ) {
    return this.aiService.generatePracticeQuestions(auth.userId, body);
  }

  @Post("voice")
  @ApiOperation({ summary: "Process bilingual voice tutor transcript with concise TTS-friendly grounded answer" })
  handleVoice(
    @CurrentAuth() auth: RequestAuthContext,
    @Body(new ZodValidationPipe(voiceTutorRequestSchema)) body: VoiceTutorRequestInput
  ) {
    return this.aiService.handleVoiceTurn(auth.userId, body);
  }

  @Post("image-doubt")
  @ApiOperation({ summary: "Validate magic bytes, strip EXIF, and analyze educational image doubt" })
  handleImageDoubt(
    @CurrentAuth() auth: RequestAuthContext,
    @Body(new ZodValidationPipe(imageDoubtRequestSchema)) body: ImageDoubtRequestInput
  ) {
    return this.aiService.handleImageDoubt(auth.userId, body);
  }
}
