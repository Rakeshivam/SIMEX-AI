import { Body, Controller, Get, Headers, Inject, Param, Post, Query, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import type { LanguageCode } from "@simex/types";
import {
  type ListAssessmentsQuery,
  type SubmitAssessmentAttemptInput,
  languageCodeSchema,
  listAssessmentsQuerySchema,
  submitAssessmentAttemptSchema,
  uuidSchema,
} from "@simex/validation";
import { CurrentAuth, OptionalAuth, type RequestAuthContext } from "../../common/decorators/auth.decorators";
import { JwtAuthGuard, OptionalJwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { AssessmentsService } from "./assessments.service";

@ApiTags("assessments")
@Controller()
export class AssessmentsController {
  constructor(
    @Inject(AssessmentsService) private readonly assessmentsService: AssessmentsService
  ) {}

  @Get("assessments")
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({ summary: "List Wave 1 bilingual assessments filtered by context, subject, or lesson" })
  listAssessments(
    @OptionalAuth() auth: RequestAuthContext | undefined,
    @Headers("x-learning-context-id") contextIdHeader: string | undefined,
    @Query(new ZodValidationPipe(listAssessmentsQuerySchema)) query: ListAssessmentsQuery
  ) {
    return this.assessmentsService.listAssessments(query, auth?.userId, contextIdHeader);
  }

  @Get("assessments/:idOrSlug")
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({ summary: "Fetch assessment questions (without leaking correct answers)" })
  getAssessmentDetail(
    @Param("idOrSlug") idOrSlug: string,
    @OptionalAuth() auth: RequestAuthContext | undefined,
    @Headers("x-learning-context-id") contextIdHeader: string | undefined,
    @Query("lang", new ZodValidationPipe(languageCodeSchema.optional())) lang?: LanguageCode
  ) {
    return this.assessmentsService.getAssessmentDetail(idOrSlug, {
      lang,
      userId: auth?.userId,
      contextIdHeader,
    });
  }

  @Post("assessments/:id/attempts")
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: "Grade assessment server-side, update MasteryRecords & lesson completion" })
  submitAttempt(
    @CurrentAuth() auth: RequestAuthContext,
    @Param("id", new ZodValidationPipe(uuidSchema)) assessmentId: string,
    @Body(new ZodValidationPipe(submitAssessmentAttemptSchema)) body: SubmitAssessmentAttemptInput
  ) {
    return this.assessmentsService.submitAttempt(auth.userId, assessmentId, body);
  }

  @Get("mastery/me")
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: "Get learner concept mastery breakdown, weak concepts & achievements" })
  getMyMastery(
    @CurrentAuth() auth: RequestAuthContext,
    @Query("lang", new ZodValidationPipe(languageCodeSchema.optional())) lang?: LanguageCode
  ) {
    return this.assessmentsService.getMyMasteryOverview(auth.userId, lang);
  }
}
