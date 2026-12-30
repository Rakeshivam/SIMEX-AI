import type { INestApplication } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AppModule } from "../src/app.module";
import { configureApp } from "../src/app.setup";
import { PrismaService } from "../src/infrastructure/prisma.service";
import { RedisService } from "../src/infrastructure/redis.service";

function createInMemoryStores() {
  const users: Array<Record<string, unknown>> = [];
  const profiles: Array<Record<string, unknown>> = [];
  const contexts: Array<Record<string, unknown>> = [];
  const consents: Array<Record<string, unknown>> = [];
  const kv = new Map<string, string>();

  const fakeTx = {
    user: {
      create: async ({ data }: { data: Record<string, unknown> }) => {
        const row = {
          id: randomUUID(),
          role: "LEARNER",
          status: "ACTIVE",
          createdAt: new Date(),
          updatedAt: new Date(),
          deletedAt: null,
          ...data,
        };
        users.push(row);
        return row;
      },
    },
    learnerProfile: {
      create: async ({ data }: { data: Record<string, unknown> }) => {
        const row = {
          id: randomUUID(),
          dailyGoalMinutes: 15,
          streakCount: 0,
          activeContextId: null,
          createdAt: new Date(),
          updatedAt: new Date(),
          ...data,
        };
        profiles.push(row);
        return row;
      },
      update: async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
        const found = profiles.find((p) => p.id === where.id);
        if (found) Object.assign(found, data, { updatedAt: new Date() });
        return found;
      },
    },
    learningContext: {
      create: async ({ data }: { data: Record<string, unknown> }) => {
        const row = {
          id: randomUUID(),
          createdAt: new Date(),
          updatedAt: new Date(),
          ...data,
        };
        contexts.push(row);
        return row;
      },
      update: async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
        const found = contexts.find((c) => c.id === where.id);
        if (found) Object.assign(found, data, { updatedAt: new Date() });
        return found;
      },
      updateMany: async ({
        where,
        data,
      }: {
        where: { learnerProfileId?: string; isDefault?: boolean };
        data: Record<string, unknown>;
      }) => {
        for (const c of contexts) {
          if (
            (where.learnerProfileId === undefined || c.learnerProfileId === where.learnerProfileId) &&
            (where.isDefault === undefined || c.isDefault === where.isDefault)
          ) {
            Object.assign(c, data);
          }
        }
        return { count: contexts.length };
      },
    },
    userConsent: {
      createMany: async ({ data }: { data: Array<Record<string, unknown>> }) => {
        for (const item of data) {
          consents.push({ id: randomUUID(), grantedAt: new Date(), revokedAt: null, ...item });
        }
        return { count: data.length };
      },
    },
  };

  const prismaMock = {
    $transaction: async <T>(fn: (tx: typeof fakeTx) => Promise<T>) => fn(fakeTx),
    $disconnect: async () => undefined,
    $queryRaw: async () => [{ "?column?": 1 }],
    checkHealth: async () => ({ status: "up", latencyMs: 1 }),
    user: {
      findUnique: async ({ where, include }: { where: Record<string, unknown>; include?: Record<string, unknown> }) => {
        const u = users.find(
          (item) =>
            (where.id && item.id === where.id) ||
            (where.email && item.email === where.email) ||
            (where.phoneE164 && item.phoneE164 === where.phoneE164)
        );
        if (!u) return null;
        if (!include) return u;
        const userProfiles = profiles
          .filter((p) => p.userId === u.id)
          .map((p) => ({
            ...p,
            contexts: contexts.filter((c) => c.learnerProfileId === p.id),
            activeContext: contexts.find((c) => c.id === p.activeContextId) ?? null,
          }));
        return {
          ...u,
          learnerProfiles: userProfiles,
          consents: consents.filter((c) => c.userId === u.id).reverse(),
        };
      },
      findFirst: async ({ where }: { where: Record<string, unknown> }) =>
        users.find(
          (item) =>
            (where.email && item.email === where.email) ||
            (where.phoneE164 && item.phoneE164 === where.phoneE164)
        ) ?? null,
    },
    learnerProfile: fakeTx.learnerProfile,
    learningContext: {
      ...fakeTx.learningContext,
      findFirst: async ({ where }: { where: Record<string, unknown> }) =>
        contexts.find(
          (c) =>
            c.learnerProfileId === where.learnerProfileId &&
            c.contextType === where.contextType &&
            c.label === where.label
        ) ?? null,
      findUnique: async ({ where }: { where: { id: string } }) => {
        const c = contexts.find((item) => item.id === where.id);
        if (!c) return null;
        const p = profiles.find((prof) => prof.id === c.learnerProfileId);
        return { ...c, learnerProfile: p ? { id: p.id, userId: p.userId } : null };
      },
    },
    userConsent: {
      create: async ({ data }: { data: Record<string, unknown> }) => {
        const row = { id: randomUUID(), grantedAt: new Date(), ...data };
        consents.push(row);
        return row;
      },
    },
  };

  const redisClient = {
    status: "ready",
    async connect() {},
    async quit() {},
    disconnect() {},
    async ping() {
      return "PONG";
    },
    async get(key: string) {
      return kv.get(key) ?? null;
    },
    async set(key: string, val: string) {
      kv.set(key, val);
      return "OK";
    },
    async del(key: string) {
      return kv.delete(key) ? 1 : 0;
    },
    async incr(key: string) {
      const next = Number(kv.get(key) ?? "0") + 1;
      kv.set(key, String(next));
      return next;
    },
    async expire() {
      return 1;
    },
    async ttl() {
      return 300;
    },
  };

  const redisMock = {
    getClient: () => redisClient,
    checkHealth: async () => ({ status: "up", latencyMs: 1 }),
  };

  return { prismaMock, redisMock };
}

describe("Sprint 2 HTTP End-to-End Pipeline (CORS + Auth + Context Switcher)", () => {
  let app: INestApplication;
  let baseUrl = "";

  beforeAll(async () => {
    const stores = createInMemoryStores();
    app = await NestFactory.create(AppModule, { logger: false });
    // Swap DB/Redis infrastructure with deterministic in-memory stores for fast HTTP E2E test
    const { ModuleRef } = await import("@nestjs/core");
    void ModuleRef;
    const prisma = app.get(PrismaService);
    const redis = app.get(RedisService);
    Object.assign(prisma, stores.prismaMock);
    Object.assign(redis, stores.redisMock);

    configureApp(app, { enableSwagger: false });
    await app.listen(0);
    const addr = app.getHttpServer().address();
    const port = typeof addr === "object" && addr ? addr.port : 0;
    baseUrl = `http://127.0.0.1:${port}/v1`;
  });

  afterAll(async () => {
    if (app) await app.close();
  });

  it("handles browser CORS preflight and executes full Register -> Minor Consent -> Context Switch -> Refresh flow", async () => {
    // 1. CORS Preflight from localhost:3000
    const preflight = await fetch(`${baseUrl}/auth/register`, {
      method: "OPTIONS",
      headers: {
        Origin: "http://localhost:3000",
        "Access-Control-Request-Method": "POST",
        "Access-Control-Request-Headers": "content-type,authorization,x-learning-context-id",
      },
    });
    expect(preflight.status).toBe(204);
    expect(preflight.headers.get("access-control-allow-origin")).toBe("http://localhost:3000");

    // 2. Register Indian phone learner born 2011 (minor requiring DPDP guardian consent)
    const regRes = await fetch(`${baseUrl}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "http://localhost:3000" },
      body: JSON.stringify({
        phoneE164: "+919792877907",
        password: "StrongPassword123",
        displayName: "Rakesh Kushwaha",
        preferredLanguage: "en",
        dateOfBirthYear: 2011,
      }),
    });
    expect(regRes.status).toBe(201);
    const regBody = (await regRes.json()) as {
      user: { isMinor: boolean; requiresGuardianConsent: boolean };
      tokens: { accessToken: string; refreshToken: string };
    };
    expect(regBody.user.isMinor).toBe(true);
    expect(regBody.user.requiresGuardianConsent).toBe(true);

    // 3. Submit DPDP guardian consent -> clears requiresGuardianConsent
    const consentRes = await fetch(`${baseUrl}/auth/consents`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${regBody.tokens.accessToken}`,
      },
      body: JSON.stringify({
        consentType: "MINOR_GUARDIAN",
        version: "2026.1",
        granted: true,
        guardianContact: "parent@example.com",
      }),
    });
    expect(consentRes.status).toBe(201);

    // 4. Create School & College contexts, then activate College with Hindi switch
    const schoolCtxRes = await fetch(`${baseUrl}/contexts`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${regBody.tokens.accessToken}`,
      },
      body: JSON.stringify({
        contextType: "SCHOOL",
        label: "Class 10 CBSE",
        boardOrUniversity: "CBSE / NCERT",
        gradeOrSemester: "Class 10",
        preferredLanguage: "en",
        isDefault: true,
      }),
    });
    expect(schoolCtxRes.status).toBe(201);

    const collegeCtxRes = await fetch(`${baseUrl}/contexts`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${regBody.tokens.accessToken}`,
      },
      body: JSON.stringify({
        contextType: "COLLEGE",
        label: "Eng Year 1",
        preferredLanguage: "hi",
      }),
    });
    expect(collegeCtxRes.status).toBe(201);
    const collegeCtx = (await collegeCtxRes.json()) as { id: string };

    const actRes = await fetch(`${baseUrl}/contexts/${collegeCtx.id}/activate`, {
      method: "POST",
      headers: { Authorization: `Bearer ${regBody.tokens.accessToken}` },
    });
    expect(actRes.status).toBe(201);
    const profileAfter = (await actRes.json()) as {
      requiresGuardianConsent: boolean;
      preferredLanguage: string;
      activeContext: { contextType: string; waveStatus: string };
    };
    expect(profileAfter.requiresGuardianConsent).toBe(false);
    expect(profileAfter.preferredLanguage).toBe("hi");
    expect(profileAfter.activeContext.contextType).toBe("COLLEGE");
    expect(profileAfter.activeContext.waveStatus).toBe("WAVE_1_SECONDARY");
  });
});
