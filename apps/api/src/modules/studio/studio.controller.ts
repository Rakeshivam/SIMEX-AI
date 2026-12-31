import { Body, Controller, Get, Inject, Param, Patch, Post, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import {
  type StudioBindComponentsInput,
  type StudioPublishInput,
  type StudioReviewDecisionInput,
  type StudioUpdateLessonTranslationInput,
  studioBindComponentsSchema,
  studioPublishSchema,
  studioReviewDecisionSchema,
  studioUpdateLessonTranslationSchema,
  uuidSchema,
} from "@simex/validation";
import { CurrentAuth, type RequestAuthContext, Roles } from "../../common/decorators/auth.decorators";
import { JwtAuthGuard, RolesGuard } from "../../common/guards/jwt-auth.guard";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { StudioService } from "./studio.service";

@ApiTags("studio")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles("AUTHOR", "REVIEWER", "ADMIN")
@Controller("studio")
export class StudioController {
  constructor(@Inject(StudioService) private readonly studioService: StudioService) {}

  @Get("dashboard")
  @ApiOperation({ summary: "Studio CMS KPI summary (Lessons, 3D, Labs, RAG Chunks, Pending Reviews)" })
  getDashboard() {
    return this.studioService.getDashboard();
  }

  @Get("lessons")
  @ApiOperation({ summary: "List all Wave 1 lessons with EN/HI editable fields & review status" })
  listLessons() {
    return this.studioService.listLessons();
  }

  @Get("experiences")
  @ApiOperation({ summary: "List all 3D/AR experiences with mesh-to-componentId bindings" })
  listExperiences() {
    return this.studioService.listExperiences();
  }

  @Patch("lessons/:id/translation")
  @ApiOperation({ summary: "Save side-by-side EN/HI lesson copy and optionally submit for SME review" })
  updateLessonTranslation(
    @CurrentAuth() auth: RequestAuthContext,
    @Param("id", new ZodValidationPipe(uuidSchema)) lessonId: string,
    @Body(new ZodValidationPipe(studioUpdateLessonTranslationSchema)) body: StudioUpdateLessonTranslationInput
  ) {
    return this.studioService.updateLessonTranslation(
      lessonId,
      { userId: auth.userId, role: auth.role },
      body
    );
  }

  @Patch("experiences/:id/components")
  @ApiOperation({ summary: "Bind canonical 3D mesh names to componentIds and bilingual annotations" })
  bindComponents(
    @Param("id", new ZodValidationPipe(uuidSchema)) experienceId: string,
    @Body(new ZodValidationPipe(studioBindComponentsSchema)) body: StudioBindComponentsInput
  ) {
    return this.studioService.bindExperienceComponents(experienceId, body);
  }

  @Post("reviews")
  @Roles("REVIEWER", "ADMIN")
  @ApiOperation({ summary: "SME/Reviewer gate: Approve or request changes with audit trail" })
  submitReview(
    @CurrentAuth() auth: RequestAuthContext,
    @Body(new ZodValidationPipe(studioReviewDecisionSchema)) body: StudioReviewDecisionInput
  ) {
    return this.studioService.recordReviewDecision(
      { userId: auth.userId, role: auth.role },
      body
    );
  }

  @Post("publish")
  @Roles("REVIEWER", "ADMIN")
  @ApiOperation({ summary: "Versioned publish of APPROVED content + automatic pgvector RAG re-indexing" })
  publish(
    @CurrentAuth() auth: RequestAuthContext,
    @Body(new ZodValidationPipe(studioPublishSchema)) body: StudioPublishInput
  ) {
    return this.studioService.publishContent(
      { userId: auth.userId, role: auth.role },
      body
    );
  }

  @Get("reviews")
  @ApiOperation({ summary: "List recent ContentReviews audit history" })
  listReviews() {
    return this.studioService.listReviews();
  }
}
