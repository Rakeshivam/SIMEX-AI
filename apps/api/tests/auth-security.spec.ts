import { UnauthorizedException } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";
import { hashPassword, verifyPassword } from "../src/common/security/crypto.util";
import { OtpService } from "../src/modules/auth/otp.service";
import { SessionTokenService } from "../src/modules/auth/session-token.service";
import { evaluateMinorStatus } from "../src/modules/profiles/profiles.service";

function createFakeRedis() {
  const store = new Map<string, string>();
  return {
    status: "ready",
    async get(key: string) {
      return store.get(key) ?? null;
    },
    async set(key: string, val: string) {
      store.set(key, val);
      return "OK";
    },
    async del(key: string) {
      return store.delete(key) ? 1 : 0;
    },
    async ttl() {
      return 300;
    },
    _store: store,
  };
}

function createFakeConfig(nodeEnv = "test") {
  const map: Record<string, string> = {
    NODE_ENV: nodeEnv,
    JWT_ACCESS_SECRET: "unit_test_access_secret_minimum_32_characters_ok",
    JWT_REFRESH_SECRET: "unit_test_refresh_secret_minimum_32_characters_ok",
    JWT_ACCESS_TTL: "15m",
    JWT_REFRESH_TTL: "30d",
  };
  return { get: (k: string) => map[k] };
}

describe("Sprint 2 Security, Refresh Rotation, OTP & DPDP Minor Check", () => {
  it("hashes and verifies passwords with scrypt", () => {
    const hash = hashPassword("SimexLearner#2026");
    expect(hash.startsWith("scrypt$")).toBe(true);
    expect(verifyPassword("SimexLearner#2026", hash)).toBe(true);
    expect(verifyPassword("WrongPassword", hash)).toBe(false);
  });

  it("rotates refresh tokens and revokes entire session family on token reuse", async () => {
    const redis = createFakeRedis();
    const prisma = {
      user: {
        findUnique: vi.fn().mockResolvedValue({
          id: "00000000-0000-0000-0000-000000000001",
          role: "LEARNER",
          status: "ACTIVE",
          deletedAt: null,
        }),
      },
    };

    const service = new SessionTokenService(
      createFakeConfig() as never,
      { getClient: () => redis } as never,
      prisma as never
    );

    const first = await service.issueTokenPair("00000000-0000-0000-0000-000000000001", "LEARNER");
    const second = await service.rotateRefreshToken(first.refreshToken);
    expect(second.refreshToken).not.toBe(first.refreshToken);

    // Replay first (stale) refresh token -> must throw and wipe family in Redis
    await expect(service.rotateRefreshToken(first.refreshToken)).rejects.toBeInstanceOf(
      UnauthorizedException
    );
    expect(redis._store.size).toBe(0);
  });

  it("enforces OTP verification attempts and hides devOtpPreview in production", async () => {
    const redis = createFakeRedis();
    const devOtp = new OtpService(createFakeConfig("development") as never, { getClient: () => redis } as never);
    const issued = await devOtp.issueOtp("+919876543210", "LOGIN");
    expect(issued.devOtpPreview).toMatch(/^\d{6}$/);

    // Wrong code attempt fails and eventually locks out at 5 attempts
    for (let i = 0; i < 5; i += 1) {
      await expect(devOtp.verifyOtp("+919876543210", "LOGIN", "000000")).rejects.toThrow();
    }
    expect(redis._store.size).toBe(0);

    // Production hides preview code completely
    const prodOtp = new OtpService(createFakeConfig("production") as never, { getClient: () => redis } as never);
    const prodIssued = await prodOtp.issueOtp("learner@example.com", "LOGIN");
    expect(prodIssued.devOtpPreview).toBeUndefined();
  });

  it("evaluates DPDP minor status accurately until unrevoked MINOR_GUARDIAN consent exists", () => {
    const minorYear = new Date().getFullYear() - 14;
    expect(evaluateMinorStatus(minorYear, [])).toEqual({
      isMinor: true,
      requiresGuardianConsent: true,
    });
    expect(
      evaluateMinorStatus(minorYear, [{ consentType: "MINOR_GUARDIAN", granted: true, revokedAt: null }])
    ).toEqual({
      isMinor: true,
      requiresGuardianConsent: false,
    });
    expect(evaluateMinorStatus(1998, [])).toEqual({
      isMinor: false,
      requiresGuardianConsent: false,
    });
  });
});
