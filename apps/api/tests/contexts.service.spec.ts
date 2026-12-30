import { ForbiddenException } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";
import { ContextsService } from "../src/modules/contexts/contexts.service";

describe("ContextsService ownership & activation", () => {
  it("blocks activating a learning context owned by another user", async () => {
    const mockPrisma = {
      learningContext: {
        findUnique: vi.fn().mockResolvedValue({
          id: "ctx-999",
          learnerProfileId: "prof-other",
          learnerProfile: { id: "prof-other", userId: "other-user" },
        }),
      },
    };
    const mockProfiles = { getProfileSummaryByUserId: vi.fn(), mapContextSummary: vi.fn() };
    const service = new ContextsService(mockPrisma as never, mockProfiles as never);

    await expect(service.activateContext("user-1", "ctx-999")).rejects.toBeInstanceOf(
      ForbiddenException
    );
  });

  it("switches active context and updates profile language without re-auth", async () => {
    const mockTx = {
      learningContext: { updateMany: vi.fn(), update: vi.fn() },
      learnerProfile: { update: vi.fn() },
    };
    const mockPrisma = {
      learningContext: {
        findUnique: vi.fn().mockResolvedValue({
          id: "ctx-school",
          learnerProfileId: "prof-1",
          preferredLanguage: "hi",
          learnerProfile: { id: "prof-1", userId: "user-1" },
        }),
      },
      $transaction: vi.fn().mockImplementation((fn: (tx: typeof mockTx) => Promise<void>) => fn(mockTx)),
    };
    const expectedSummary = { userId: "user-1", preferredLanguage: "hi" };
    const mockProfiles = {
      getProfileSummaryByUserId: vi.fn().mockResolvedValue(expectedSummary),
    };

    const service = new ContextsService(mockPrisma as never, mockProfiles as never);
    const result = await service.activateContext("user-1", "ctx-school");

    expect(mockTx.learnerProfile.update).toHaveBeenCalledWith({
      where: { id: "prof-1" },
      data: { activeContextId: "ctx-school", preferredLanguage: "hi" },
    });
    expect(result).toEqual(expectedSummary);
  });
});
