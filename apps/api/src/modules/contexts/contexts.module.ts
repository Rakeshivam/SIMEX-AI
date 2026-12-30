import { Module } from "@nestjs/common";
import { ProfilesModule } from "../profiles/profiles.module";
import { ContextsController } from "./contexts.controller";
import { ContextsService } from "./contexts.service";

@Module({
  imports: [ProfilesModule],
  controllers: [ContextsController],
  providers: [ContextsService],
  exports: [ContextsService],
})
export class ContextsModule {}
