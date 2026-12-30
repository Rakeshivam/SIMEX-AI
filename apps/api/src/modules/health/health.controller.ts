import { Controller, Get, Inject, Res } from "@nestjs/common";
import { ApiOperation, ApiResponse, ApiTags } from "@nestjs/swagger";
import type { Response } from "express";
import { HealthService } from "./health.service";

@ApiTags("health")
@Controller("health")
export class HealthController {
  constructor(@Inject(HealthService) private readonly healthService: HealthService) {}

  @Get()
  @ApiOperation({ summary: "Service health check (PostgreSQL + Redis readiness)" })
  @ApiResponse({ status: 200, description: "API and backing stores healthy." })
  @ApiResponse({ status: 503, description: "One or more backing stores degraded/unreachable." })
  async getHealth(@Res({ passthrough: true }) res: Response) {
    const result = await this.healthService.check();
    if (result.status !== "ok") {
      res.status(503);
    }
    return result;
  }
}
