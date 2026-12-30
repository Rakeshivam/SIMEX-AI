import { Body, Controller, Get, Inject, Patch, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { type UpdateProfileInput, updateProfileSchema } from "@simex/validation";
import { CurrentAuth, type RequestAuthContext } from "../../common/decorators/auth.decorators";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { ProfilesService } from "./profiles.service";

@ApiTags("profiles")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("profiles")
export class ProfilesController {
  constructor(@Inject(ProfilesService) private readonly profilesService: ProfilesService) {}

  @Get("me")
  @ApiOperation({ summary: "Get authenticated learner profile, active context, and DPDP consent status" })
  getMe(@CurrentAuth() auth: RequestAuthContext) {
    return this.profilesService.getProfileSummaryByUserId(auth.userId);
  }

  @Patch("me")
  @ApiOperation({ summary: "Update display name, EN/HI language preference, or daily learning goal" })
  updateMe(
    @CurrentAuth() auth: RequestAuthContext,
    @Body(new ZodValidationPipe(updateProfileSchema)) body: UpdateProfileInput
  ) {
    return this.profilesService.updateMyProfile(auth.userId, body);
  }
}
