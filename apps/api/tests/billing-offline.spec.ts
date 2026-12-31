import { BadRequestException, ForbiddenException } from "@nestjs/common";
import type { ConfigService } from "@nestjs/config";
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { BillingService } from "../src/modules/billing/billing.service";
import { WAVE_1_PLANS_SEED } from "../src/modules/billing/wave1-plans-seed";
import type { PrismaService } from "../src/infrastructure/prisma.service";

function makeBillingHarness(overrides: Record<string, string | undefined> = {}) {
  const plans = WAVE_1_PLANS_SEED.map((p, i) => ({
    id: `plan-id-${i + 1}`,
    ...p,
    isActive: true,
  }));
  const subscriptions = new Map<string, Record<string, unknown>>();
  const purchases: Array<Record<string, unknown>> = [];

  const experienceRow = {
    id: "exp-heart-1",
    slug: "human-heart-cutaway",
    currentVersion: 1,
    status: "PUBLISHED",
    assets: [
      {
        role: "PRIMARY_MODEL",
        assetVersion: {
          qualityTier: "HIGH",
          storageKey: "assets/human-heart-cutaway/v1/high.glb",
          cdnUrl: "https://cdn.example.invalid/high.glb",
          sha256: "b".repeat(64),
          byteSize: 4_000_000,
          compression: "DRACO_KTX2",
        },
      },
      {
        role: "PRIMARY_MODEL",
        assetVersion: {
          qualityTier: "LOW",
          storageKey: "assets/human-heart-cutaway/v1/low.glb",
          cdnUrl: "https://cdn.example.invalid/low.glb",
          sha256: "a".repeat(64),
          byteSize: 1_200_000,
          compression: "DRACO",
        },
      },
    ],
  };

  const prismaMock = {
    plan: {
      findMany: async () => plans,
      findUnique: async ({ where }: { where: { code?: string; id?: string } }) =>
        plans.find((p) => (where.code && p.code === where.code) || (where.id && p.id === where.id)) ?? null,
    },
    subscription: {
      findUnique: async ({ where }: { where: { userId: string } }) => {
        const sub = subscriptions.get(where.userId);
        if (!sub) return null;
        return { ...sub, plan: plans.find((p) => p.id === sub.planId) };
      },
      upsert: async ({
        where,
        update,
        create,
      }: {
        where: { userId: string };
        update: Record<string, unknown>;
        create: Record<string, unknown>;
      }) => {
        const existing = subscriptions.get(where.userId);
        const next = existing ? { ...existing, ...update } : { id: "sub-1", ...create };
        subscriptions.set(where.userId, next);
        return next;
      },
      update: async ({ where, data }: { where: { userId: string }; data: Record<string, unknown> }) => {
        const existing = subscriptions.get(where.userId);
        if (existing) Object.assign(existing, data);
        return existing;
      },
    },
    purchase: {
      findUnique: async ({ where }: { where: { idempotencyKey: string } }) =>
        purchases.find((p) => p.idempotencyKey === where.idempotencyKey) ?? null,
      findMany: async ({ where }: { where: { userId: string } }) =>
        purchases.filter((p) => p.userId === where.userId),
      create: async ({ data }: { data: Record<string, unknown> }) => {
        const row = { id: `pur-${purchases.length + 1}`, createdAt: new Date(), ...data };
        purchases.push(row);
        return row;
      },
    },
    experience: {
      findFirst: async ({ where }: { where: { slug: string } }) =>
        where.slug === experienceRow.slug ? experienceRow : null,
    },
  };

  const envMap: Record<string, string | undefined> = {
    NODE_ENV: "test",
    ...overrides,
  };
  const configMock = {
    get: <T = string>(key: string): T | undefined => envMap[key] as T | undefined,
  } as unknown as ConfigService;

  const service = new BillingService(prismaMock as unknown as PrismaService, configMock);
  return { service, purchases };
}

describe("BillingService & Offline Download Manifest (Sprint 11)", () => {
  it("lists Wave 1 plans in EN and HI with server-defined INR prices", async () => {
    const { service } = makeBillingHarness();
    const enPlans = await service.listPlans("en");
    expect(enPlans.map((p) => [p.code, p.priceInrMonthly])).toEqual([
      ["FREE", 0],
      ["PLUS", 149],
      ["PRO", 299],
    ]);
    const hiPlans = await service.listPlans("hi");
    expect(hiPlans[1]?.title).toBe("सिमेक्स प्लस");
  });

  it("activates PLUS idempotently without double-inserting purchases and blocks cross-user key replay", async () => {
    const { service, purchases } = makeBillingHarness();
    const first = await service.verifyPurchase("user-1", {
      planCode: "PLUS",
      provider: "MOCK_DEV",
      idempotencyKey: "idem-plus-key-001",
    });
    expect(first.tier).toBe("PLUS");
    expect(first.dailyAiQuota).toBe(100);
    expect(first.recentPurchases[0]?.amountInr).toBe(149);
    expect(first.billingModeNotice).toContain("MOCK_DEV".replace("MOCK_DEV", "Dev Sandbox"));

    const dup = await service.verifyPurchase("user-1", {
      planCode: "PLUS",
      provider: "MOCK_DEV",
      idempotencyKey: "idem-plus-key-001",
    });
    expect(dup.tier).toBe("PLUS");
    expect(purchases).toHaveLength(1);

    await expect(
      service.verifyPurchase("user-2", {
        planCode: "PRO",
        provider: "MOCK_DEV",
        idempotencyKey: "idem-plus-key-001",
      })
    ).rejects.toThrow(ForbiddenException);
  });

  it("rejects unconfigured live store providers and disables MOCK_DEV in production", async () => {
    const { service } = makeBillingHarness();
    await expect(
      service.verifyPurchase("user-1", {
        planCode: "PRO",
        provider: "GOOGLE_PLAY",
        idempotencyKey: "idem-play-001",
      })
    ).rejects.toThrow(BadRequestException);

    const prod = makeBillingHarness({ NODE_ENV: "production" });
    await expect(
      prod.service.verifyPurchase("user-1", {
        planCode: "PRO",
        provider: "MOCK_DEV",
        idempotencyKey: "idem-prod-001",
      })
    ).rejects.toThrow(ForbiddenException);
  });

  it("cancels renewal cleanly and generates deterministic SHA-256 offline manifest", async () => {
    const { service } = makeBillingHarness({
      CDN_PUBLIC_BASE_URL: "https://media.simex.local",
    });
    await service.verifyPurchase("user-1", {
      planCode: "PRO",
      provider: "MOCK_DEV",
      idempotencyKey: "idem-pro-001",
    });
    const canceled = await service.cancelSubscription("user-1");
    expect(canceled.tier).toBe("PRO");
    expect(canceled.cancelAtPeriodEnd).toBe(true);

    const manifest = await service.getOfflineDownloadManifest("user-1", "human-heart-cutaway");
    expect(manifest.offlineDownloadLimit).toBe(50);
    expect(manifest.assets[0]?.qualityTier).toBe("LOW");
    expect(manifest.assets[0]?.url).toBe("https://media.simex.local/assets/human-heart-cutaway/v1/low.glb");
    expect(manifest.totalByteSize).toBe(5_200_000);
    const expectedHash = createHash("sha256")
      .update(`LOW:${"a".repeat(64)}|HIGH:${"b".repeat(64)}`)
      .digest("hex");
    expect(manifest.bundleSha256).toBe(expectedHash);
  });
});
