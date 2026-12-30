import { Module } from "@nestjs/common";
import { CatalogModule } from "../catalog/catalog.module";
import { ExperiencesModule } from "../experiences/experiences.module";
import { LessonsController } from "./lessons.controller";
import { LessonsService } from "./lessons.service";

@Module({
  imports: [CatalogModule, ExperiencesModule],
  controllers: [LessonsController],
  providers: [LessonsService],
  exports: [LessonsService],
})
export class LessonsModule {}
