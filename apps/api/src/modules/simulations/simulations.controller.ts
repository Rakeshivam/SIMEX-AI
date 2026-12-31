import { Body, Controller, Get, Headers, Inject, Param, Post, Query, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import {
  type ListSimulationsQuery,
  type RunSimulationSessionInput,
  listSimulationsQuerySchema,
  runSimulationSessionSchema,
} from "@simex/validation";
import { CurrentAuth, OptionalAuth, type RequestAuthContext } from "../../common/decorators/auth.decorators";
import { JwtAuthGuard, OptionalJwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { SimulationsService } from "./simulations.service";

@ApiTags("simulations")
@Controller("simulations")
export class SimulationsController {
  constructor(
    @Inject(SimulationsService) private readonly simulationsService: SimulationsService
  ) {}

  @Get()
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({ summary: "List Wave 1 deterministic virtual labs (Physics, Chemistry, Engineering)" })
  listSimulations(
    @OptionalAuth() auth: RequestAuthContext | undefined,
    @Headers("x-learning-context-id") contextIdHeader: string | undefined,
    @Query(new ZodValidationPipe(listSimulationsQuerySchema)) query: ListSimulationsQuery
  ) {
    return this.simulationsService.listSimulations(query, auth?.userId, contextIdHeader);
  }

  @Get("sessions/me")
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: "List learner's saved verified virtual lab simulation runs" })
  listMySessions(@CurrentAuth() auth: RequestAuthContext) {
    return this.simulationsService.listMySessions(auth.userId);
  }

  @Post(":slug/sessions")
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: "Compute simulation server-side deterministically and persist verified session" })
  runAndSaveSession(
    @CurrentAuth() auth: RequestAuthContext,
    @Param("slug") slug: string,
    @Body(new ZodValidationPipe(runSimulationSessionSchema)) body: RunSimulationSessionInput
  ) {
    return this.simulationsService.runAndSaveSession(auth.userId, slug, body);
  }
}
