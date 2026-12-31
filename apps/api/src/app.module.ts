import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { validateApiEnv } from "./config/env.schema";
import { InfrastructureModule } from "./infrastructure/infrastructure.module";
import { AuthModule } from "./modules/auth/auth.module";
import { CatalogModule } from "./modules/catalog/catalog.module";
import { ContextsModule } from "./modules/contexts/contexts.module";
import { AiModule } from "./modules/ai/ai.module";
import { ArSessionsModule } from "./modules/ar-sessions/ar-sessions.module";
import { AssessmentsModule } from "./modules/assessments/assessments.module";
import { BillingModule } from "./modules/billing/billing.module";
import { ExperiencesModule } from "./modules/experiences/experiences.module";
import { HealthModule } from "./modules/health/health.module";
import { LessonsModule } from "./modules/lessons/lessons.module";
import { ProfilesModule } from "./modules/profiles/profiles.module";
import { RecommendationsModule } from "./modules/recommendations/recommendations.module";
import { SimulationsModule } from "./modules/simulations/simulations.module";
import { StudioModule } from "./modules/studio/studio.module";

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
    LessonsModule,
    RecommendationsModule,
    SimulationsModule,
    AssessmentsModule,
    ArSessionsModule,
    BillingModule,
    AiModule,
    StudioModule,
  ],
})
export class AppModule {}
