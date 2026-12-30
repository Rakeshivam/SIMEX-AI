import { Module } from "@nestjs/common";
import { CatalogModule } from "../catalog/catalog.module";
import { ExperiencesController } from "./experiences.controller";
import { ExperiencesService } from "./experiences.service";

@Module({
  imports: [CatalogModule],
  controllers: [ExperiencesController],
  providers: [ExperiencesService],
  exports: [ExperiencesService],
})
export class ExperiencesModule {}
