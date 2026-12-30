import { Body, Controller, Get, Inject, Param, Patch, Post, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import {
  type CreateLearningContextInput,
  type UpdateLearningContextInput,
  createLearningContextSchema,
  updateLearningContextSchema,
  uuidSchema,
} from "@simex/validation";
import { CurrentAuth, type RequestAuthContext } from "../../common/decorators/auth.decorators";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { ContextsService } from "./contexts.service";

@ApiTags("contexts")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("contexts")
export class ContextsController {
  constructor(@Inject(ContextsService) private readonly contextsService: ContextsService) {}

  @Get()
  @ApiOperation({ summary: "List all School/College/Professional contexts for current learner" })
  listContexts(@CurrentAuth() auth: RequestAuthContext) {
    return this.contextsService.listContexts(auth.userId);
  }

  @Post()
  @ApiOperation({ summary: "Create a new learning context under current learner profile" })
  createContext(
    @CurrentAuth() auth: RequestAuthContext,
    @Body(new ZodValidationPipe(createLearningContextSchema)) body: CreateLearningContextInput
  ) {
    return this.contextsService.createContext(auth.userId, body);
  }

  @Patch(":id")
  @ApiOperation({ summary: "Update learning context metadata" })
  updateContext(
    @CurrentAuth() auth: RequestAuthContext,
    @Param("id", new ZodValidationPipe(uuidSchema)) contextId: string,
    @Body(new ZodValidationPipe(updateLearningContextSchema)) body: UpdateLearningContextInput
  ) {
    return this.contextsService.updateContext(auth.userId, contextId, body);
  }

  @Post(":id/activate")
  @ApiOperation({ summary: "Switch active learning context without re-authentication" })
  activateContext(
    @CurrentAuth() auth: RequestAuthContext,
    @Param("id", new ZodValidationPipe(uuidSchema)) contextId: string
  ) {
    return this.contextsService.activateContext(auth.userId, contextId);
  }
}
