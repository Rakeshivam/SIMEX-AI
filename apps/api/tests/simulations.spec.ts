import { describe, expect, it } from "vitest";
import { WAVE_1_SIMULATION_BLUEPRINTS } from "@simex/content-schema";
import { SimulationsService } from "../src/modules/simulations/simulations.service";
import type { PrismaService } from "../src/infrastructure/prisma.service";
import type { CatalogService } from "../src/modules/catalog/catalog.service";

describe("Sprint 9 SimulationsService (Authoritative Server-Side Compute)", () => {
  it("lists bilingual labs, clamps out-of-range inputs, and saves verified readings", async () => {
    const savedRows: Array<Record<string, unknown>> = [];
    const ohmBp = WAVE_1_SIMULATION_BLUEPRINTS[0]!;
    const prismaMock = {
      simulation: {
        findMany: async () => [
          {
            id: "sim-ohm-1",
            slug: ohmBp.slug,
            version: 1,
            domain: ohmBp.domain,
            subjectSlug: ohmBp.subjectSlug,
            recommendedContexts: ohmBp.recommendedContexts,
            titleI18n: ohmBp.titleI18n,
            descriptionI18n: ohmBp.descriptionI18n,
            formulaDisplay: ohmBp.formulaDisplay,
            safetyNoteI18n: ohmBp.safetyNoteI18n,
            observationPromptI18n: ohmBp.observationPromptI18n,
            inputsJson: ohmBp.inputs,
            outputsJson: ohmBp.outputs,
          },
        ],
        findFirst: async () => ({ id: "sim-ohm-1", slug: ohmBp.slug }),
      },
      simulationSession: {
        create: async ({ data }: { data: Record<string, unknown> }) => {
          const row = { id: "sess-1", createdAt: new Date(), ...data };
          savedRows.push(row);
          return row;
        },
        findMany: async () =>
          savedRows.map((r) => ({ ...r, simulation: { slug: ohmBp.slug } })),
      },
    } as unknown as PrismaService;

    const catalogMock = {
      resolveScope: async () => ({
        learnerProfileId: "prof-1",
        language: "hi" as const,
      }),
    } as unknown as CatalogService;

    const service = new SimulationsService(prismaMock, catalogMock);
    const list = await service.listSimulations({ lang: "hi" });
    expect(list[0]?.title).toContain("ओम का नियम");

    // Attempt to send voltageV=999 -> must clamp strictly to max=24 V!
    const run = await service.runAndSaveSession("u1", "dc-ohms-law-lab", {
      inputs: { voltageV: 999, resistanceOhm: 6 },
    });
    expect(run.validatedInputs.voltageV).toBe(24);
    expect(run.computedOutputs.currentA).toBe(4);
    expect(run.warning).toContain("2 A");
  });
});
