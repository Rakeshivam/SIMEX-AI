import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { validateApiEnv } from "./config/env.schema";
import { InfrastructureModule } from "./infrastructure/infrastructure.module";
import {
  AiModule,
  AuthModule,
  CatalogModule,
  ContextsModule,
  ExperiencesModule,
  ProfilesModule,
  SimulationsModule,
  StudioModule,
} from "./modules/domain-placeholders.modules";
import { HealthModule } from "./modules/health/health.module";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [".env", "../../.env"],
      validate: validateApiEnv,
    }),
    InfrastructureModule,
    HealthModule,
    AuthModule,
    ProfilesModule,
    ContextsModule,
    CatalogModule,
    ExperiencesModule,
    SimulationsModule,
    AiModule,
    StudioModule,
  ],
})
export class AppModule {}
