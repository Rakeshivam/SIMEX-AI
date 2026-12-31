import { Body, Controller, Get, Inject, Param, Post, Query, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import {
  type LanguageCode,
} from "@simex/types";
import {
  type VerifyPurchaseInput,
  languageCodeSchema,
  verifyPurchaseSchema,
} from "@simex/validation";
import { CurrentAuth, type RequestAuthContext } from "../../common/decorators/auth.decorators";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { BillingService } from "./billing.service";

@ApiTags("billing")
@Controller("billing")
export class BillingController {
  constructor(@Inject(BillingService) private readonly billingService: BillingService) {}

  @Get("plans")
  @ApiOperation({ summary: "List Wave 1 B2C subscription plans (Free ₹0, Plus ₹149, Pro ₹299)" })
  listPlans(@Query("lang") langRaw?: string) {
    const parsed = languageCodeSchema.safeParse(langRaw);
    const lang: LanguageCode = parsed.success ? parsed.data : "en";
    return this.billingService.listPlans(lang);
  }

  @Get("me")
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: "Read current learner's server-authoritative entitlements and purchases" })
  getMyEntitlements(@CurrentAuth() auth: RequestAuthContext) {
    return this.billingService.getMyEntitlements(auth.userId);
  }

  @Post("verify-purchase")
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({
    summary: "Verify purchase idempotently (MOCK_DEV sandbox only until store/payment creds are configured)",
  })
  verifyPurchase(
    @CurrentAuth() auth: RequestAuthContext,
    @Body(new ZodValidationPipe(verifyPurchaseSchema)) body: VerifyPurchaseInput
  ) {
    return this.billingService.verifyPurchase(auth.userId, body);
  }

  @Post("cancel")
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: "Cancel renewal at end of current billing period" })
  cancelSubscription(@CurrentAuth() auth: RequestAuthContext) {
    return this.billingService.cancelSubscription(auth.userId);
  }
}

@ApiTags("downloads")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("downloads")
export class DownloadsController {
  constructor(@Inject(BillingService) private readonly billingService: BillingService) {}

  @Get("manifest/:experienceSlug")
  @ApiOperation({ summary: "Get SHA-256 checksummed offline 3D asset bundle manifest for an experience" })
  getOfflineManifest(
    @CurrentAuth() auth: RequestAuthContext,
    @Param("experienceSlug") experienceSlug: string
  ) {
    return this.billingService.getOfflineDownloadManifest(auth.userId, experienceSlug);
  }
}
