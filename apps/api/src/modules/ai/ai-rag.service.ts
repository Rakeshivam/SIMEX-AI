import { Inject, Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type { AiCitation, LanguageCode, LearningContextType } from "@simex/types";
import { PrismaService } from "../../infrastructure/prisma.service";
import { computeLocalEmbedding, cosineSimilarity, toPgVectorLiteral } from "./embedding.util";
import { WAVE_1_RAG_CHUNKS_SEED } from "./wave1-rag-seed";

export interface RetrievedChunkResult {
  citation: AiCitation;
  chunkText: string;
}

interface RawPgVectorRow {
  id: string;
  source_type: "LESSON" | "EXPERIENCE_COMPONENT" | "SIMULATION_GUIDE" | "GLOSSARY";
  chunk_text: string;
  metadata_json: Record<string, unknown> | null;
  similarity: number;
}

@Injectable()
export class AiRagService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(ConfigService) private readonly configService: ConfigService
  ) {}

  async searchApprovedChunks(opts: {
    query: string;
    language: LanguageCode;
    contextType?: LearningContextType;
    experienceSlug?: string | null;
    componentId?: string | null;
    limit?: number;
  }): Promise<RetrievedChunkResult[]> {
    const limit = opts.limit ?? 4;
    const dims = Number(this.configService.get<number>("AI_EMBEDDING_DIMENSIONS") ?? 1536);
    const queryVec = computeLocalEmbedding(opts.query, dims);
    const vectorLiteral = toPgVectorLiteral(queryVec);

    // 1. Primary path: Real PostgreSQL pgvector cosine similarity search over approved active chunks.
    try {
      const rows = await this.prisma.$queryRaw<RawPgVectorRow[]>`
        SELECT
          "id",
          "source_type",
          "chunk_text",
          "metadata_json",
          (1 - ("embedding" <=> ${vectorLiteral}::vector))::float AS "similarity"
        FROM "AIRetrievalChunks"
        WHERE "is_active" = true
          AND "language" = ${opts.language}
        ORDER BY
          CASE
            WHEN ${opts.componentId ?? ""} <> '' AND ("metadata_json"->>'componentId') = ${opts.componentId ?? ""} THEN 0
            WHEN ${opts.experienceSlug ?? ""} <> '' AND ("metadata_json"->>'experienceSlug') = ${opts.experienceSlug ?? ""} THEN 1
            ELSE 2
          END,
          "embedding" <=> ${vectorLiteral}::vector ASC
        LIMIT ${limit}
      `;

      if (Array.isArray(rows) && rows.length > 0 && rows[0]?.chunk_text) {
        return rows.map((row) => {
          const meta = row.metadata_json ?? {};
          return {
            citation: {
              chunkId: row.id,
              title: String(meta.title ?? "SIMEX AI Approved Reference"),
              sourceType: row.source_type,
              curriculumCode: meta.curriculumCode ? String(meta.curriculumCode) : null,
              experienceSlug: meta.experienceSlug ? String(meta.experienceSlug) : null,
              componentId: meta.componentId ? String(meta.componentId) : null,
              similarity: Number(Number(row.similarity ?? 0).toFixed(4)),
            },
            chunkText: row.chunk_text,
          };
        });
      }
    } catch {
      // Fall through to deterministic in-memory Wave 1 seed retrieval (e.g. unit tests or before 0004 seed)
    }

    // 2. Deterministic fallback over approved Wave 1 chunks in matching language (then EN if sparse)
    const candidates = WAVE_1_RAG_CHUNKS_SEED.filter((c) => c.language === opts.language);
    const pool = candidates.length > 0 ? candidates : WAVE_1_RAG_CHUNKS_SEED.filter((c) => c.language === "en");

    const scored = pool
      .map((chunk) => {
        const chunkVec = computeLocalEmbedding(`${chunk.chunkText} ${chunk.title}`, dims);
        let score = cosineSimilarity(queryVec, chunkVec);
        if (opts.componentId && chunk.componentId === opts.componentId) score += 0.45;
        if (opts.experienceSlug && chunk.experienceSlug === opts.experienceSlug) score += 0.25;
        if (opts.contextType && chunk.contextType === opts.contextType) score += 0.08;
        return { chunk, score };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);

    return scored.map(({ chunk, score }) => ({
      citation: {
        chunkId: chunk.chunkKey,
        title: chunk.title,
        sourceType: chunk.sourceType,
        curriculumCode: chunk.curriculumCode,
        experienceSlug: chunk.experienceSlug,
        componentId: chunk.componentId,
        similarity: Number(Math.min(1, Math.max(0, score)).toFixed(4)),
      },
      chunkText: chunk.chunkText,
    }));
  }
}
