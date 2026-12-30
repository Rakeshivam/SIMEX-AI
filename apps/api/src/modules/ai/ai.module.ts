import { Module } from "@nestjs/common";
import { CatalogModule } from "../catalog/catalog.module";
import { AiController } from "./ai.controller";
import { AiQuotaService } from "./ai-quota.service";
import { AiRagService } from "./ai-rag.service";
import { AiSafetyService } from "./ai-safety.service";
import { AiService } from "./ai.service";
import { AiToolsService } from "./ai-tools.service";
import { MockLlmGateway } from "./llm-gateway";

@Module({
  imports: [CatalogModule],
  controllers: [AiController],
  providers: [
    AiService,
    AiRagService,
    AiToolsService,
    AiSafetyService,
    AiQuotaService,
    MockLlmGateway,
  ],
  exports: [AiService, AiRagService],
})
export class AiModule {}
