import { Module } from "@nestjs/common";
import { CatalogModule } from "../catalog/catalog.module";
import { SimulationsController } from "./simulations.controller";
import { SimulationsService } from "./simulations.service";

@Module({
  imports: [CatalogModule],
  controllers: [SimulationsController],
  providers: [SimulationsService],
  exports: [SimulationsService],
})
export class SimulationsModule {}
