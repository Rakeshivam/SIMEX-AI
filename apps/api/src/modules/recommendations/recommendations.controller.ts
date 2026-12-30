import { Controller, Get, Headers, Inject, Query, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import type { LanguageCode } from "@simex/types";
import { languageCodeSchema } from "@simex/validation";
import { CurrentAuth, type RequestAuthContext } from "../../common/decorators/auth.decorators";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { RecommendationsService } from "./recommendations.service";

@ApiTags("recommendations")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("recommendations")
export class RecommendationsController {
  constructor(
    @Inject(RecommendationsService) private readonly recommendationsService: RecommendationsService
  ) {}

  @Get("home")
  @ApiOperation({ summary: "Get context-adaptive learner Home feed (daily goal, shortcuts, continue learning, Wave 1 highlights)" })
  getHome(
    @CurrentAuth() auth: RequestAuthContext,
    @Headers("x-learning-context-id") contextIdHeader: string | undefined,
    @Query("lang", new ZodValidationPipe(languageCodeSchema.optional())) lang?: LanguageCode
  ) {
    return this.recommendationsService.getHomeRecommendations(auth.userId, lang, contextIdHeader);
  }
}
