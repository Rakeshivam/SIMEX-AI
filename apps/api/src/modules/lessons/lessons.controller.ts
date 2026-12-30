import { Body, Controller, Get, Headers, Inject, Param, Put, Query, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import type { LanguageCode } from "@simex/types";
import {
  type SaveLessonProgressInput,
  languageCodeSchema,
  saveLessonProgressSchema,
  uuidSchema,
} from "@simex/validation";
import { CurrentAuth, OptionalAuth, type RequestAuthContext } from "../../common/decorators/auth.decorators";
import { JwtAuthGuard, OptionalJwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { LessonsService } from "./lessons.service";

@ApiTags("lessons")
@Controller("lessons")
export class LessonsController {
  constructor(@Inject(LessonsService) private readonly lessonsService: LessonsService) {}

  @Get(":idOrSlug")
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({ summary: "Get lesson content, pinned 3D/AR experience, and saved progress state" })
  getLessonDetail(
    @Param("idOrSlug") idOrSlug: string,
    @OptionalAuth() auth: RequestAuthContext | undefined,
    @Headers("x-learning-context-id") contextIdHeader: string | undefined,
    @Query("lang", new ZodValidationPipe(languageCodeSchema.optional())) lang?: LanguageCode
  ) {
    return this.lessonsService.getLessonDetail(idOrSlug, {
      lang,
      userId: auth?.userId,
      contextIdHeader,
    });
  }

  @Put(":id/progress")
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: "Persist Experience Player camera, active layers, selected part, and completion" })
  saveLessonProgress(
    @CurrentAuth() auth: RequestAuthContext,
    @Param("id", new ZodValidationPipe(uuidSchema)) lessonId: string,
    @Body(new ZodValidationPipe(saveLessonProgressSchema)) body: SaveLessonProgressInput
  ) {
    return this.lessonsService.saveLessonProgress(auth.userId, lessonId, body);
  }
}
