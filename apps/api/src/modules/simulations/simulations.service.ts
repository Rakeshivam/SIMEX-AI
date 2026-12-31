import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { runDeterministicSimulation } from "@simex/content-schema";
import type { SimulationSessionView, SimulationSummaryView } from "@simex/types";
import type { ListSimulationsQuery, RunSimulationSessionInput } from "@simex/validation";
import { PrismaService } from "../../infrastructure/prisma.service";
import { pickI18n } from "../catalog/catalog.mapper";
import { CatalogService } from "../catalog/catalog.service";

@Injectable()
export class SimulationsService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(CatalogService) private readonly catalogService: CatalogService
  ) {}

  async listSimulations(
    query: ListSimulationsQuery,
    userId?: string,
    contextIdHeader?: string
  ): Promise<SimulationSummaryView[]> {
    const scope = await this.catalogService.resolveScope(
      userId,
      query.lang,
      query.contextType,
      contextIdHeader
    );

    const rows = await this.prisma.simulation.findMany({
      where: {
        status: "PUBLISHED",
        ...(query.domain ? { domain: query.domain } : {}),
        ...(query.contextType ? { recommendedContexts: { has: query.contextType } } : {}),
      },
      orderBy: { slug: "asc" },
    });

    return rows.map((row) => {
      const rawInputs = Array.isArray(row.inputsJson) ? row.inputsJson : [];
      const rawOutputs = Array.isArray(row.outputsJson) ? row.outputsJson : [];
      return {
        id: row.id,
        slug: row.slug,
        version: row.version,
        domain: row.domain,
        subjectSlug: row.subjectSlug,
        recommendedContexts: row.recommendedContexts,
        title: pickI18n(row.titleI18n, scope.language),
        description: pickI18n(row.descriptionI18n, scope.language),
        formulaDisplay: row.formulaDisplay,
        safetyNote: pickI18n(row.safetyNoteI18n, scope.language),
        observationPrompt: pickI18n(row.observationPromptI18n, scope.language),
        inputs: rawInputs.map((item) => {
          const inp = item as Record<string, unknown>;
          return {
            key: String(inp.key ?? ""),
            label: pickI18n(inp.labelI18n, scope.language),
            unit: String(inp.unit ?? ""),
            min: Number(inp.min ?? 0),
            max: Number(inp.max ?? 100),
            step: Number(inp.step ?? 1),
            defaultValue: Number(inp.defaultValue ?? 0),
          };
        }),
        outputs: rawOutputs.map((item) => {
          const out = item as Record<string, unknown>;
          return {
            key: String(out.key ?? ""),
            label: pickI18n(out.labelI18n, scope.language),
            unit: String(out.unit ?? ""),
          };
        }),
      };
    });
  }

  async runAndSaveSession(
    userId: string,
    slug: string,
    input: RunSimulationSessionInput
  ): Promise<SimulationSessionView> {
    const scope = await this.catalogService.resolveScope(userId);
    if (!scope.learnerProfileId) {
      throw new NotFoundException({ code: "PROFILE_NOT_FOUND", message: "Learner profile missing." });
    }

    const sim = await this.prisma.simulation.findFirst({
      where: { slug, status: "PUBLISHED" },
    });
    if (!sim) {
      throw new NotFoundException({ code: "SIMULATION_NOT_FOUND", message: "Published simulation not found." });
    }

    // Authoritative server-side computation — NEVER trusts client-calculated outputs.
    const computed = runDeterministicSimulation(slug, input.inputs);
    const saved = await this.prisma.simulationSession.create({
      data: {
        simulationId: sim.id,
        learnerProfileId: scope.learnerProfileId,
        inputsJson: computed.validatedInputs as object,
        computedOutputsJson: computed.computedOutputs as object,
        warningMessage: computed.warning,
      },
    });

    return {
      id: saved.id,
      simulationSlug: slug,
      validatedInputs: computed.validatedInputs,
      computedOutputs: computed.computedOutputs,
      warning: computed.warning,
      createdAt: saved.createdAt.toISOString(),
    };
  }

  async listMySessions(userId: string): Promise<SimulationSessionView[]> {
    const scope = await this.catalogService.resolveScope(userId);
    if (!scope.learnerProfileId) return [];

    const rows = await this.prisma.simulationSession.findMany({
      where: { learnerProfileId: scope.learnerProfileId },
      orderBy: { createdAt: "desc" },
      take: 20,
      include: { simulation: { select: { slug: true } } },
    });

    return rows.map((row) => ({
      id: row.id,
      simulationSlug: row.simulation.slug,
      validatedInputs: (row.inputsJson ?? {}) as Record<string, number>,
      computedOutputs: (row.computedOutputsJson ?? {}) as Record<string, number | string>,
      warning: row.warningMessage,
      createdAt: row.createdAt.toISOString(),
    }));
  }
}
