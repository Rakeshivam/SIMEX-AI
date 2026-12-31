import { Module } from "@nestjs/common";
import { CatalogModule } from "../catalog/catalog.module";
import { ArSessionsController } from "./ar-sessions.controller";
import { ArSessionsService } from "./ar-sessions.service";

@Module({
  imports: [CatalogModule],
  controllers: [ArSessionsController],
  providers: [ArSessionsService],
  exports: [ArSessionsService],
})
export class ArSessionsModule {}
