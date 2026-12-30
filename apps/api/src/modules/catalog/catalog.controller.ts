import { Controller, Get, Headers, Inject, Param, Post, Query, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import type { LanguageCode } from "@simex/types";
import {
  type ListCoursesQuery,
  type ListSubjectsQuery,
  type UnifiedSearchQuery,
  languageCodeSchema,
  listCoursesQuerySchema,
  listSubjectsQuerySchema,
  unifiedSearchQuerySchema,
  uuidSchema,
} from "@simex/validation";
import { CurrentAuth, OptionalAuth, type RequestAuthContext } from "../../common/decorators/auth.decorators";
import { JwtAuthGuard, OptionalJwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { CatalogService } from "./catalog.service";

@ApiTags("catalog")
@Controller()
export class CatalogController {
  constructor(@Inject(CatalogService) private readonly catalogService: CatalogService) {}

  @Get("subjects")
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({ summary: "List subjects adapted to active or requested learning context" })
  listSubjects(
    @OptionalAuth() auth: RequestAuthContext | undefined,
    @Headers("x-learning-context-id") contextIdHeader: string | undefined,
    @Query(new ZodValidationPipe(listSubjectsQuerySchema)) query: ListSubjectsQuery
  ) {
    return this.catalogService.listSubjects(query, auth?.userId, contextIdHeader);
  }

  @Get("courses")
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({ summary: "List paginated published courses filtered by context, subject, modality, or search query" })
  listCourses(
    @OptionalAuth() auth: RequestAuthContext | undefined,
    @Headers("x-learning-context-id") contextIdHeader: string | undefined,
    @Query(new ZodValidationPipe(listCoursesQuerySchema)) query: ListCoursesQuery
  ) {
    return this.catalogService.listCourses(query, auth?.userId, contextIdHeader);
  }

  @Get("courses/:idOrSlug")
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({ summary: "Get full course details, chapters, lessons, and enrollment state" })
  getCourseDetail(
    @Param("idOrSlug") idOrSlug: string,
    @OptionalAuth() auth: RequestAuthContext | undefined,
    @Headers("x-learning-context-id") contextIdHeader: string | undefined,
    @Query("lang", new ZodValidationPipe(languageCodeSchema.optional())) lang?: LanguageCode
  ) {
    return this.catalogService.getCourseDetail(idOrSlug, {
      lang,
      userId: auth?.userId,
      contextIdHeader,
    });
  }

  @Post("courses/:id/enroll")
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: "Enroll authenticated learner in a published course" })
  enrollInCourse(
    @CurrentAuth() auth: RequestAuthContext,
    @Param("id", new ZodValidationPipe(uuidSchema)) courseId: string,
    @Headers("x-learning-context-id") contextIdHeader: string | undefined
  ) {
    return this.catalogService.enrollInCourse(auth.userId, courseId, contextIdHeader);
  }

  @Get("search")
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({ summary: "Unified bilingual search across subjects, courses, lessons, 3D/AR & labs" })
  unifiedSearch(
    @OptionalAuth() auth: RequestAuthContext | undefined,
    @Headers("x-learning-context-id") contextIdHeader: string | undefined,
    @Query(new ZodValidationPipe(unifiedSearchQuerySchema)) query: UnifiedSearchQuery
  ) {
    return this.catalogService.unifiedSearch(query, auth?.userId, contextIdHeader);
  }
}
