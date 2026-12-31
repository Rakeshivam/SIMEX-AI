import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type {
  BillingEntitlementResponse,
  BillingProvider,
  LanguageCode,
  OfflineDownloadManifestResponse,
  PlanSummaryView,
  QualityTier,
  SubscriptionTier,
} from "@simex/types";
import type { VerifyPurchaseInput } from "@simex/validation";
import { createHash } from "node:crypto";
import { PrismaService } from "../../infrastructure/prisma.service";
import { pickI18n } from "../catalog/catalog.mapper";
import { WAVE_1_PLANS_SEED } from "./wave1-plans-seed";

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
const QUALITY_SORT_ORDER: Record<QualityTier, number> = {
  LOW: 1,
  MEDIUM: 2,
  HIGH: 3,
  AR_OPTIMIZED: 4,
};

function pickI18nStringList(raw: unknown, lang: LanguageCode): string[] {
  if (!raw || typeof raw !== "object") return [];
  const rec = raw as { en?: unknown; hi?: unknown };
  const chosen = lang === "hi" ? rec.hi : rec.en;
  const fallback = rec.en;
  const list = Array.isArray(chosen) ? chosen : Array.isArray(fallback) ? fallback : [];
  return list.filter((item): item is string => typeof item === "string");
}

function getBillingModeNotice(nodeEnv: string | undefined): string {
  return nodeEnv === "production"
    ? "Server-verified entitlements active."
    : "Dev Sandbox Verification · ₹0 Real Charge";
}

@Injectable()
export class BillingService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(ConfigService) private readonly configService: ConfigService
  ) {}

  async listPlans(lang: LanguageCode = "en"): Promise<PlanSummaryView[]> {
    const rows = await this.prisma.plan.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
    });

    if (rows.length === 0) {
      return WAVE_1_PLANS_SEED.map((p) => ({
        id: `seed-plan-${p.code.toLowerCase()}`,
        code: p.code,
        title: lang === "hi" ? p.titleI18n.hi : p.titleI18n.en,
        description: lang === "hi" ? p.descriptionI18n.hi : p.descriptionI18n.en,
        priceInrMonthly: p.priceInrMonthly,
        dailyAiQuota: p.dailyAiQuota,
        offlineDownloadLimit: p.offlineDownloadLimit,
        features: lang === "hi" ? p.featuresI18n.hi : p.featuresI18n.en,
      }));
    }

    return rows.map((row) => ({
      id: row.id,
      code: row.code as SubscriptionTier,
      title: pickI18n(row.titleI18n, lang),
      description: pickI18n(row.descriptionI18n, lang),
      priceInrMonthly: row.priceInrMonthly,
      dailyAiQuota: row.dailyAiQuota,
      offlineDownloadLimit: row.offlineDownloadLimit,
      features: pickI18nStringList(row.featuresI18n, lang),
    }));
  }

  async getMyEntitlements(userId: string): Promise<BillingEntitlementResponse> {
    const [sub, freePlan, purchases] = await Promise.all([
      this.prisma.subscription.findUnique({
        where: { userId },
        include: { plan: true },
      }),
      this.prisma.plan.findUnique({ where: { code: "FREE" } }),
      this.prisma.purchase.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        take: 10,
      }),
    ]);

    const nodeEnv = this.configService.get<string>("NODE_ENV");
    const isExpired = sub ? sub.currentPeriodEnd.getTime() < Date.now() && sub.plan.code !== "FREE" : false;
    const effectivePlan = !sub || isExpired ? freePlan : sub.plan;

    const fallbackFree = WAVE_1_PLANS_SEED[0]!;
    const tier = (effectivePlan?.code ?? "FREE") as SubscriptionTier;
    const dailyAiQuota = effectivePlan?.dailyAiQuota ?? fallbackFree.dailyAiQuota;
    const offlineDownloadLimit =
      effectivePlan?.offlineDownloadLimit ?? fallbackFree.offlineDownloadLimit;

    return {
      tier,
      provider: (sub?.provider ?? "MOCK_DEV") as BillingProvider,
      status: isExpired ? "EXPIRED" : ((sub?.status ?? "ACTIVE") as BillingEntitlementResponse["status"]),
      dailyAiQuota,
      offlineDownloadLimit,
      cancelAtPeriodEnd: sub?.cancelAtPeriodEnd ?? false,
      currentPeriodEnd: sub?.currentPeriodEnd ? sub.currentPeriodEnd.toISOString() : null,
      billingModeNotice: getBillingModeNotice(nodeEnv),
      recentPurchases: purchases.map((p) => ({
        id: p.id,
        planCode: p.planCode as SubscriptionTier,
        provider: p.provider as BillingProvider,
        amountInr: p.amountInr,
        status: p.status as "VERIFIED" | "REJECTED" | "REFUNDED",
        idempotencyKey: p.idempotencyKey,
        createdAt: p.createdAt.toISOString(),
      })),
    };
  }

  private assertProviderAvailable(provider: BillingProvider): void {
    const nodeEnv = this.configService.get<string>("NODE_ENV");
    if (provider === "MOCK_DEV") {
      if (nodeEnv === "production") {
        throw new ForbiddenException({
          code: "SANDBOX_DISABLED_IN_PRODUCTION",
          message: "MOCK_DEV billing verification is disabled in production.",
        });
      }
      return;
    }

    if (provider === "GOOGLE_PLAY") {
      const secret = this.configService.get<string>("GOOGLE_PLAY_SERVICE_ACCOUNT_JSON_PATH");
      if (!secret) {
        throw new BadRequestException({
          code: "PROVIDER_NOT_CONFIGURED",
          message: "Google Play Billing verification is not configured on this server yet.",
        });
      }
      throw new BadRequestException({
        code: "LIVE_ADAPTER_REQUIRED",
        message: "Live Google Play Developer API receipt adapter is pending store credentials.",
      });
    }

    if (provider === "APPLE_IAP") {
      const secret = this.configService.get<string>("APPLE_IAP_ISSUER_ID");
      if (!secret) {
        throw new BadRequestException({
          code: "PROVIDER_NOT_CONFIGURED",
          message: "Apple App Store Server API verification is not configured on this server yet.",
        });
      }
      throw new BadRequestException({
        code: "LIVE_ADAPTER_REQUIRED",
        message: "Live Apple App Store Server API adapter is pending store credentials.",
      });
    }

    if (provider === "WEB_RAZORPAY") {
      const secret = this.configService.get<string>("WEB_BILLING_WEBHOOK_SECRET");
      if (!secret) {
        throw new BadRequestException({
          code: "PROVIDER_NOT_CONFIGURED",
          message: "Web Razorpay signature verification is not configured on this server yet.",
        });
      }
      throw new BadRequestException({
        code: "LIVE_ADAPTER_REQUIRED",
        message: "Live Razorpay HMAC verification adapter is pending merchant onboarding.",
      });
    }
  }

  async verifyPurchase(
    userId: string,
    input: VerifyPurchaseInput
  ): Promise<BillingEntitlementResponse> {
    this.assertProviderAvailable(input.provider);

    const existingPurchase = await this.prisma.purchase.findUnique({
      where: { idempotencyKey: input.idempotencyKey },
    });
    if (existingPurchase) {
      if (existingPurchase.userId !== userId) {
        throw new ForbiddenException({
          code: "IDEMPOTENCY_KEY_CONFLICT",
          message: "This idempotency key belongs to another learner account.",
        });
      }
      return this.getMyEntitlements(userId);
    }

    const plan = await this.prisma.plan.findUnique({
      where: { code: input.planCode },
    });
    if (!plan) {
      throw new NotFoundException({
        code: "PLAN_NOT_FOUND",
        message: `Plan ${input.planCode} not found. Run Prisma seed to load Wave 1 plans.`,
      });
    }

    const now = new Date();
    const periodEnd = new Date(now.getTime() + THIRTY_DAYS_MS);

    await this.prisma.purchase.create({
      data: {
        userId,
        planCode: plan.code,
        provider: input.provider,
        idempotencyKey: input.idempotencyKey,
        externalReceiptRef: input.receiptRef ?? `mock_dev_${input.idempotencyKey.slice(0, 16)}`,
        amountInr: plan.priceInrMonthly,
        status: "VERIFIED",
      },
    });

    await this.prisma.subscription.upsert({
      where: { userId },
      update: {
        planId: plan.id,
        provider: input.provider,
        status: "ACTIVE",
        currentPeriodStart: now,
        currentPeriodEnd: periodEnd,
        cancelAtPeriodEnd: false,
      },
      create: {
        userId,
        planId: plan.id,
        provider: input.provider,
        status: "ACTIVE",
        currentPeriodStart: now,
        currentPeriodEnd: periodEnd,
        cancelAtPeriodEnd: false,
      },
    });

    return this.getMyEntitlements(userId);
  }

  async cancelSubscription(userId: string): Promise<BillingEntitlementResponse> {
    const existing = await this.prisma.subscription.findUnique({
      where: { userId },
      include: { plan: true },
    });
    if (existing && existing.plan.code !== "FREE") {
      await this.prisma.subscription.update({
        where: { userId },
        data: { cancelAtPeriodEnd: true },
      });
    }
    return this.getMyEntitlements(userId);
  }

  async getOfflineDownloadManifest(
    userId: string,
    experienceSlug: string
  ): Promise<OfflineDownloadManifestResponse> {
    const [entitlements, exp] = await Promise.all([
      this.getMyEntitlements(userId),
      this.prisma.experience.findFirst({
        where: { slug: experienceSlug, status: "PUBLISHED" },
        include: {
          assets: {
            where: { role: "PRIMARY_MODEL" },
            include: { assetVersion: true },
          },
        },
      }),
    ]);

    if (!exp) {
      throw new NotFoundException({
        code: "EXPERIENCE_NOT_FOUND",
        message: `Published experience '${experienceSlug}' not found.`,
      });
    }

    const cdnBase = this.configService.get<string>("CDN_PUBLIC_BASE_URL")?.replace(/\/+$/, "");

    const assets = exp.assets
      .map((ea) => {
        const av = ea.assetVersion;
        const resolvedUrl = cdnBase && av.storageKey ? `${cdnBase}/${av.storageKey}` : av.cdnUrl;
        return {
          qualityTier: av.qualityTier as QualityTier,
          url: resolvedUrl,
          sha256: av.sha256,
          byteSize: av.byteSize,
          compression: av.compression as "NONE" | "DRACO" | "KTX2" | "DRACO_KTX2",
        };
      })
      .sort((a, b) => (QUALITY_SORT_ORDER[a.qualityTier] ?? 99) - (QUALITY_SORT_ORDER[b.qualityTier] ?? 99));

    const hashSource = assets.map((a) => `${a.qualityTier}:${a.sha256}`).join("|");
    const bundleSha256 = createHash("sha256").update(hashSource).digest("hex");
    const totalByteSize = assets.reduce((sum, a) => sum + a.byteSize, 0);

    return {
      experienceSlug: exp.slug,
      version: exp.currentVersion,
      tier: entitlements.tier,
      offlineDownloadLimit: entitlements.offlineDownloadLimit,
      bundleSha256,
      totalByteSize,
      assets,
    };
  }
}
