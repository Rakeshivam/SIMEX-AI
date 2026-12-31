import { Module } from "@nestjs/common";
import { CatalogModule } from "../catalog/catalog.module";
import { BillingController, DownloadsController } from "./billing.controller";
import { BillingService } from "./billing.service";

@Module({
  imports: [CatalogModule],
  controllers: [BillingController, DownloadsController],
  providers: [BillingService],
  exports: [BillingService],
})
export class BillingModule {}
