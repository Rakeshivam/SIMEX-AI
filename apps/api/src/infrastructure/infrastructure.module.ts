import { Global, Module } from "@nestjs/common";
import { JwtAuthGuard, RolesGuard } from "../common/guards/jwt-auth.guard";
import { RateLimitService } from "../common/security/rate-limit.service";
import { PrismaService } from "./prisma.service";
import { RedisService } from "./redis.service";

@Global()
@Module({
  providers: [PrismaService, RedisService, RateLimitService, JwtAuthGuard, RolesGuard],
  exports: [PrismaService, RedisService, RateLimitService, JwtAuthGuard, RolesGuard],
})
export class InfrastructureModule {}
