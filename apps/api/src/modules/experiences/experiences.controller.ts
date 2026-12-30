import { Controller, Get, Headers, Inject, Param, Query, UseGuards } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import type { LanguageCode } from "@simex/types";
import {
  type GetAssetDownloadQuery,
  type GetExperienceQuery,
  type ListExperiencesQuery,
  getAssetDownloadQuerySchema,
  getExperienceQuerySchema,
  listExperiencesQuerySchema,
  uuidSchema,
} from "@simex/validation";
import { OptionalAuth, type RequestAuthContext } from "../../common/decorators/auth.decorators";
import { OptionalJwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { ExperiencesService } from "./experiences.service";

@ApiTags("experiences")
@Controller()
export class ExperiencesController {
  constructor(
    @Inject(ExperiencesService) private readonly experiencesService: ExperiencesService
  ) {}

  @Get("experiences")
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({ summary: "List reusable 3D/AR experiences adapted by context & quality tier" })
  listExperiences(
    @OptionalAuth() auth: RequestAuthContext | undefined,
    @Headers("x-learning-context-id") contextIdHeader: string | undefined,
    @Query(new ZodValidationPipe(listExperiencesQuerySchema)) query: ListExperiencesQuery
  ) {
    return this.experiencesService.listExperiences(query, auth?.userId, contextIdHeader);
  }

  @Get("experiences/:idOrSlug")
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({ summary: "Get canonical experience manifest, component tree, layers & adaptive asset tier" })
  getExperienceDetail(
    @Param("idOrSlug") idOrSlug: string,
    @OptionalAuth() auth: RequestAuthContext | undefined,
    @Headers("x-learning-context-id") contextIdHeader: string | undefined,
    @Query(new ZodValidationPipe(getExperienceQuerySchema)) query: GetExperienceQuery
  ) {
    return this.experiencesService.getExperienceDetail(idOrSlug, {
      qualityTier: query.qualityTier,
      lang: query.lang as LanguageCode | undefined,
      userId: auth?.userId,
      contextIdHeader,
    });
  }

  @Get("assets/:id/download-url")
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({ summary: "Get checksummed CDN/local object storage asset download metadata" })
  getAssetDownloadUrl(
    @Param("id", new ZodValidationPipe(uuidSchema)) assetId: string,
    @Query(new ZodValidationPipe(getAssetDownloadQuerySchema)) query: GetAssetDownloadQuery
  ) {
    return this.experiencesService.getAssetDownloadUrl(assetId, query.qualityTier);
  }
}
