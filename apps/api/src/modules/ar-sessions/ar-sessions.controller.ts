import { Body, Controller, Get, Inject, Param, Patch, Post, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import {
  type CompleteArSessionInput,
  type CreateArSessionInput,
  completeArSessionSchema,
  createArSessionSchema,
  uuidSchema,
} from "@simex/validation";
import { CurrentAuth, type RequestAuthContext } from "../../common/decorators/auth.decorators";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { ArSessionsService } from "./ar-sessions.service";

@ApiTags("ar-sessions")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("ar-sessions")
export class ArSessionsController {
  constructor(
    @Inject(ArSessionsService) private readonly arSessionsService: ArSessionsService
  ) {}

  @Post()
  @ApiOperation({ summary: "Record privacy-safe AR session start or unsupported fallback (zero camera frames)" })
  createSession(
    @CurrentAuth() auth: RequestAuthContext,
    @Body(new ZodValidationPipe(createArSessionSchema)) body: CreateArSessionInput
  ) {
    return this.arSessionsService.createSession(auth.userId, body);
  }

  @Patch(":id/complete")
  @ApiOperation({ summary: "Save final AR tracking metrics, planes count & session outcome" })
  completeSession(
    @CurrentAuth() auth: RequestAuthContext,
    @Param("id", new ZodValidationPipe(uuidSchema)) sessionId: string,
    @Body(new ZodValidationPipe(completeArSessionSchema)) body: CompleteArSessionInput
  ) {
    return this.arSessionsService.completeSession(auth.userId, sessionId, body);
  }

  @Get("me")
  @ApiOperation({ summary: "List recent AR session telemetry records for active learner" })
  listMySessions(@CurrentAuth() auth: RequestAuthContext) {
    return this.arSessionsService.listMySessions(auth.userId);
  }
}
