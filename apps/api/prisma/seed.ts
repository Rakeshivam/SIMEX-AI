import { PrismaClient } from "@prisma/client";
import {
  WAVE_1_COURSES_SEED,
  WAVE_1_CURRICULA_SEED,
  WAVE_1_SUBJECTS_SEED,
} from "../src/modules/catalog/wave1-seed-data";
import { WAVE_1_EXPERIENCES_SEED } from "../src/modules/experiences/wave1-experiences-seed";
import { computeLocalEmbedding, toPgVectorLiteral } from "../src/modules/ai/embedding.util";
import { WAVE_1_RAG_CHUNKS_SEED } from "../src/modules/ai/wave1-rag-seed";
import { WAVE_1_ASSESSMENTS_SEED } from "../src/modules/assessments/wave1-assessments-seed";
import { WAVE_1_PLANS_SEED } from "../src/modules/billing/wave1-plans-seed";
import { WAVE_1_SIMULATION_BLUEPRINTS } from "@simex/content-schema";

const prisma = new PrismaClient();

export async function runWave1Seed(): Promise<void> {
  const curriculumIdByCode = new Map<string, string>();
  for (const c of WAVE_1_CURRICULA_SEED) {
    const row = await prisma.curriculum.upsert({
      where: { code: c.code },
      update: {
        nameI18n: c.nameI18n as object,
        contextType: c.contextType,
        authority: c.authority,
        isActive: true,
      },
      create: {
        code: c.code,
        nameI18n: c.nameI18n as object,
        contextType: c.contextType,
        authority: c.authority,
        regionCode: "IN",
        isActive: true,
      },
    });
    curriculumIdByCode.set(c.code, row.id);
  }

  const subjectIdBySlug = new Map<string, string>();
  for (const s of WAVE_1_SUBJECTS_SEED) {
    const row = await prisma.subject.upsert({
      where: { slug: s.slug },
      update: {
        titleI18n: s.titleI18n as object,
        descriptionI18n: s.descriptionI18n as object,
        iconKey: s.iconKey,
        colorHex: s.colorHex,
        supportedContexts: s.supportedContexts,
        sortOrder: s.sortOrder,
        isActive: true,
      },
      create: {
        slug: s.slug,
        titleI18n: s.titleI18n as object,
        descriptionI18n: s.descriptionI18n as object,
        iconKey: s.iconKey,
        colorHex: s.colorHex,
        supportedContexts: s.supportedContexts,
        sortOrder: s.sortOrder,
        isActive: true,
      },
    });
    subjectIdBySlug.set(s.slug, row.id);
  }

  for (const courseDef of WAVE_1_COURSES_SEED) {
    const subjectId = subjectIdBySlug.get(courseDef.subjectSlug);
    const curriculumId = curriculumIdByCode.get(courseDef.curriculumCode);
    if (!subjectId || !curriculumId) {
      throw new Error(`Missing subject/curriculum reference for course ${courseDef.slug}`);
    }

    const course = await prisma.course.upsert({
      where: { slug: courseDef.slug },
      update: {
        subjectId,
        titleI18n: courseDef.titleI18n as object,
        summaryI18n: courseDef.summaryI18n as object,
        contextType: courseDef.contextType,
        difficulty: courseDef.difficulty,
        requiredTier: courseDef.requiredTier,
        status: "PUBLISHED",
        thumbnailKey: courseDef.thumbnailKey,
      },
      create: {
        subjectId,
        slug: courseDef.slug,
        titleI18n: courseDef.titleI18n as object,
        summaryI18n: courseDef.summaryI18n as object,
        contextType: courseDef.contextType,
        difficulty: courseDef.difficulty,
        requiredTier: courseDef.requiredTier,
        status: "PUBLISHED",
        publishedAt: new Date(),
        thumbnailKey: courseDef.thumbnailKey,
      },
    });

    await prisma.curriculumMapping.upsert({
      where: {
        curriculumId_courseId: { curriculumId, courseId: course.id },
      },
      update: { externalStandardCode: courseDef.curriculumCode },
      create: {
        curriculumId,
        courseId: course.id,
        externalStandardCode: courseDef.curriculumCode,
      },
    });

    for (const chDef of courseDef.chapters) {
      const chapter = await prisma.chapter.upsert({
        where: { courseId_slug: { courseId: course.id, slug: chDef.slug } },
        update: {
          titleI18n: chDef.titleI18n as object,
          sortOrder: chDef.sortOrder,
          estimatedMinutes: chDef.estimatedMinutes,
          status: "PUBLISHED",
        },
        create: {
          courseId: course.id,
          slug: chDef.slug,
          titleI18n: chDef.titleI18n as object,
          sortOrder: chDef.sortOrder,
          estimatedMinutes: chDef.estimatedMinutes,
          status: "PUBLISHED",
        },
      });

      for (const lsDef of chDef.lessons) {
        const lesson = await prisma.lesson.upsert({
          where: { chapterId_slug: { chapterId: chapter.id, slug: lsDef.slug } },
          update: {
            titleI18n: lsDef.titleI18n as object,
            summaryI18n: lsDef.summaryI18n as object,
            primaryModality: lsDef.primaryModality,
            estimatedMinutes: lsDef.estimatedMinutes,
            supports3d: lsDef.supports3d,
            supportsAr: lsDef.supportsAr,
            supportsSimulation: lsDef.supportsSimulation,
            experienceSlug: lsDef.experienceSlug ?? null,
            simulationSlug: lsDef.simulationSlug ?? null,
            requiredTier: lsDef.requiredTier ?? "FREE",
            status: "PUBLISHED",
            sortOrder: lsDef.sortOrder,
          },
          create: {
            chapterId: chapter.id,
            slug: lsDef.slug,
            titleI18n: lsDef.titleI18n as object,
            summaryI18n: lsDef.summaryI18n as object,
            primaryModality: lsDef.primaryModality,
            estimatedMinutes: lsDef.estimatedMinutes,
            supports3d: lsDef.supports3d,
            supportsAr: lsDef.supportsAr,
            supportsSimulation: lsDef.supportsSimulation,
            experienceSlug: lsDef.experienceSlug ?? null,
            simulationSlug: lsDef.simulationSlug ?? null,
            requiredTier: lsDef.requiredTier ?? "FREE",
            status: "PUBLISHED",
            sortOrder: lsDef.sortOrder,
          },
        });

        await prisma.curriculumMapping.upsert({
          where: {
            curriculumId_lessonId: { curriculumId, lessonId: lesson.id },
          },
          update: { externalStandardCode: courseDef.curriculumCode },
          create: {
            curriculumId,
            lessonId: lesson.id,
            externalStandardCode: courseDef.curriculumCode,
          },
        });
      }
    }
  }

  for (const exp of WAVE_1_EXPERIENCES_SEED) {
    const experience = await prisma.experience.upsert({
      where: { slug: exp.slug },
      update: {
        titleI18n: exp.titleI18n as object,
        descriptionI18n: exp.descriptionI18n as object,
        primarySubject: exp.primarySubject,
        recommendedContexts: exp.recommendedContexts,
        supportsWeb3d: exp.supportsWeb3d,
        supportsMobile3d: exp.supportsMobile3d,
        supportsMarkerlessAr: exp.supportsMarkerlessAr,
        defaultCameraPreset: exp.defaultCameraPreset as object,
        arPlacementConfig: (exp.arPlacementConfig ?? null) as object,
        layersJson: exp.layers as object,
        animationsJson: exp.animations as object,
        componentAnnotationsI18n: exp.components as object,
        status: "PUBLISHED",
        currentVersion: exp.version,
      },
      create: {
        slug: exp.slug,
        titleI18n: exp.titleI18n as object,
        descriptionI18n: exp.descriptionI18n as object,
        primarySubject: exp.primarySubject,
        recommendedContexts: exp.recommendedContexts,
        supportsWeb3d: exp.supportsWeb3d,
        supportsMobile3d: exp.supportsMobile3d,
        supportsMarkerlessAr: exp.supportsMarkerlessAr,
        defaultCameraPreset: exp.defaultCameraPreset as object,
        arPlacementConfig: (exp.arPlacementConfig ?? null) as object,
        layersJson: exp.layers as object,
        animationsJson: exp.animations as object,
        componentAnnotationsI18n: exp.components as object,
        status: "PUBLISHED",
        currentVersion: exp.version,
      },
    });

    const asset = await prisma.asset.upsert({
      where: { slug: `${exp.slug}-glb` },
      update: { assetType: "MODEL_GLB", licenseType: "SIMEX_ORIGINAL_CC_BY" },
      create: {
        slug: `${exp.slug}-glb`,
        assetType: "MODEL_GLB",
        licenseType: "SIMEX_ORIGINAL_CC_BY",
        ownerOrg: "SIMEX AI",
      },
    });

    for (const variant of exp.assetVariants) {
      const av = await prisma.assetVersion.upsert({
        where: {
          assetId_version_qualityTier: {
            assetId: asset.id,
            version: exp.version,
            qualityTier: variant.qualityTier,
          },
        },
        update: {
          cdnUrl: variant.cdnUrl,
          compression: variant.compression,
          triangleCount: variant.triangleCount,
          byteSize: variant.byteSize,
          sha256: variant.sha256,
          isLatest: true,
        },
        create: {
          assetId: asset.id,
          version: exp.version,
          qualityTier: variant.qualityTier,
          storageKey: `assets/${exp.slug}/v${exp.version}/${variant.qualityTier.toLowerCase()}.glb`,
          cdnUrl: variant.cdnUrl,
          compression: variant.compression,
          triangleCount: variant.triangleCount,
          byteSize: variant.byteSize,
          sha256: variant.sha256,
          isLatest: true,
        },
      });

      await prisma.experienceAsset.upsert({
        where: {
          experienceId_assetVersionId_role: {
            experienceId: experience.id,
            assetVersionId: av.id,
            role: "PRIMARY_MODEL",
          },
        },
        update: {},
        create: {
          experienceId: experience.id,
          assetVersionId: av.id,
          role: "PRIMARY_MODEL",
        },
      });
    }
  }

  for (const chunk of WAVE_1_RAG_CHUNKS_SEED) {
    const embeddingLiteral = toPgVectorLiteral(computeLocalEmbedding(chunk.chunkText + " " + chunk.title, 1536));
    const metadata = JSON.stringify({
      title: chunk.title,
      curriculumCode: chunk.curriculumCode,
      experienceSlug: chunk.experienceSlug,
      lessonSlug: chunk.lessonSlug,
      componentId: chunk.componentId,
      subjectSlug: chunk.subjectSlug,
    });
    await prisma.$executeRaw`
      INSERT INTO "AIRetrievalChunks" (
        "chunk_key", "source_type", "source_id", "context_type",
        "language", "approved_version", "chunk_text", "metadata_json",
        "embedding", "is_active"
      )
      VALUES (
        ${chunk.chunkKey},
        ${chunk.sourceType}::"RetrievalSourceType",
        ${chunk.sourceId}::uuid,
        ${chunk.contextType}::"LearningContextType",
        ${chunk.language},
        ${chunk.approvedVersion},
        ${chunk.chunkText},
        ${metadata}::jsonb,
        ${embeddingLiteral}::vector,
        true
      )
      ON CONFLICT ("chunk_key") DO UPDATE SET
        "chunk_text" = EXCLUDED."chunk_text",
        "metadata_json" = EXCLUDED."metadata_json",
        "embedding" = EXCLUDED."embedding",
        "is_active" = true
    `;
  }

  for (const assessmentSeed of WAVE_1_ASSESSMENTS_SEED) {
    const assessment = await prisma.assessment.upsert({
      where: { slug: assessmentSeed.slug },
      update: {
        lessonSlug: assessmentSeed.lessonSlug,
        experienceSlug: assessmentSeed.experienceSlug,
        subjectSlug: assessmentSeed.subjectSlug,
        contextType: assessmentSeed.contextType,
        assessmentType: assessmentSeed.assessmentType,
        titleI18n: assessmentSeed.titleI18n as object,
        descriptionI18n: assessmentSeed.descriptionI18n as object,
        passingPercent: assessmentSeed.passingPercent,
        estimatedMinutes: assessmentSeed.estimatedMinutes,
        status: "PUBLISHED",
      },
      create: {
        slug: assessmentSeed.slug,
        lessonSlug: assessmentSeed.lessonSlug,
        experienceSlug: assessmentSeed.experienceSlug,
        subjectSlug: assessmentSeed.subjectSlug,
        contextType: assessmentSeed.contextType,
        assessmentType: assessmentSeed.assessmentType,
        titleI18n: assessmentSeed.titleI18n as object,
        descriptionI18n: assessmentSeed.descriptionI18n as object,
        passingPercent: assessmentSeed.passingPercent,
        estimatedMinutes: assessmentSeed.estimatedMinutes,
        status: "PUBLISHED",
      },
    });

    for (let i = 0; i < assessmentSeed.questions.length; i += 1) {
      const q = assessmentSeed.questions[i]!;
      await prisma.question.upsert({
        where: {
          assessmentId_questionKey: {
            assessmentId: assessment.id,
            questionKey: q.questionKey,
          },
        },
        update: {
          conceptKey: q.conceptKey,
          questionType: q.questionType,
          promptI18n: q.promptI18n as object,
          optionsI18n: q.optionsI18n as object,
          correctIndex: q.correctIndex,
          explanationI18n: q.explanationI18n as object,
          difficulty: q.difficulty,
          sortOrder: i + 1,
        },
        create: {
          assessmentId: assessment.id,
          questionKey: q.questionKey,
          conceptKey: q.conceptKey,
          questionType: q.questionType,
          promptI18n: q.promptI18n as object,
          optionsI18n: q.optionsI18n as object,
          correctIndex: q.correctIndex,
          explanationI18n: q.explanationI18n as object,
          difficulty: q.difficulty,
          sortOrder: i + 1,
        },
      });
    }
  }

  for (const sim of WAVE_1_SIMULATION_BLUEPRINTS) {
    await prisma.simulation.upsert({
      where: { slug: sim.slug },
      update: {
        version: sim.version,
        domain: sim.domain,
        subjectSlug: sim.subjectSlug,
        recommendedContexts: sim.recommendedContexts,
        titleI18n: sim.titleI18n as object,
        descriptionI18n: sim.descriptionI18n as object,
        formulaDisplay: sim.formulaDisplay,
        safetyNoteI18n: sim.safetyNoteI18n as object,
        observationPromptI18n: sim.observationPromptI18n as object,
        inputsJson: sim.inputs as object,
        outputsJson: sim.outputs as object,
        status: "PUBLISHED",
      },
      create: {
        slug: sim.slug,
        version: sim.version,
        domain: sim.domain,
        subjectSlug: sim.subjectSlug,
        recommendedContexts: sim.recommendedContexts,
        titleI18n: sim.titleI18n as object,
        descriptionI18n: sim.descriptionI18n as object,
        formulaDisplay: sim.formulaDisplay,
        safetyNoteI18n: sim.safetyNoteI18n as object,
        observationPromptI18n: sim.observationPromptI18n as object,
        inputsJson: sim.inputs as object,
        outputsJson: sim.outputs as object,
        status: "PUBLISHED",
      },
    });
  }

  for (const plan of WAVE_1_PLANS_SEED) {
    await prisma.plan.upsert({
      where: { code: plan.code },
      update: {
        titleI18n: plan.titleI18n as object,
        descriptionI18n: plan.descriptionI18n as object,
        priceInrMonthly: plan.priceInrMonthly,
        dailyAiQuota: plan.dailyAiQuota,
        offlineDownloadLimit: plan.offlineDownloadLimit,
        featuresI18n: plan.featuresI18n as object,
        isActive: true,
        sortOrder: plan.sortOrder,
      },
      create: {
        code: plan.code,
        titleI18n: plan.titleI18n as object,
        descriptionI18n: plan.descriptionI18n as object,
        priceInrMonthly: plan.priceInrMonthly,
        dailyAiQuota: plan.dailyAiQuota,
        offlineDownloadLimit: plan.offlineDownloadLimit,
        featuresI18n: plan.featuresI18n as object,
        isActive: true,
        sortOrder: plan.sortOrder,
      },
    });
  }
}

if (require.main === module) {
  runWave1Seed()
    .then(() => {
      console.log("SIMEX AI Wave 1 catalog seeded successfully.");
    })
    .catch((err) => {
      console.error("Wave 1 seed failed:", err);
      process.exitCode = 1;
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
