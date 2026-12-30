import type { Response } from "express";
import { describe, expect, it, vi } from "vitest";
import { HealthController } from "../src/modules/health/health.controller";
import { HealthService } from "../src/modules/health/health.service";

describe("HealthController", () => {
  it("returns ok (200) when both Postgres and Redis report up", async () => {
    const mockPrisma = { checkHealth: vi.fn().mockResolvedValue({ status: "up", latencyMs: 3 }) };
    const mockRedis = { checkHealth: vi.fn().mockResolvedValue({ status: "up", latencyMs: 2 }) };
    const service = new HealthService(mockPrisma as never, mockRedis as never);
    const controller = new HealthController(service);

    const statusSpy = vi.fn();
    const res = { status: statusSpy } as unknown as Response;

    const payload = await controller.getHealth(res);
    expect(payload.status).toBe("ok");
    expect(payload.service).toBe("simex-api");
    expect(statusSpy).not.toHaveBeenCalled();
  });

  it("sets status 503 and returns degraded when a dependency is down", async () => {
    const mockPrisma = { checkHealth: vi.fn().mockResolvedValue({ status: "down", message: "refused" }) };
    const mockRedis = { checkHealth: vi.fn().mockResolvedValue({ status: "up", latencyMs: 1 }) };
    const service = new HealthService(mockPrisma as never, mockRedis as never);
    const controller = new HealthController(service);

    const statusSpy = vi.fn();
    const res = { status: statusSpy } as unknown as Response;

    const payload = await controller.getHealth(res);
    expect(payload.status).toBe("degraded");
    expect(statusSpy).toHaveBeenCalledWith(503);
  });
});
