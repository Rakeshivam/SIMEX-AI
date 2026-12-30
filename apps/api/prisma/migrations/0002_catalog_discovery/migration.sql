-- Sprint 3 Catalog, Discovery, Enrollments & Progress Schema

CREATE TYPE "LearningModality" AS ENUM ('TEXT_INTERACTIVE', 'THREE_D', 'MARKERLESS_AR', 'SIMULATION', 'AI_GUIDED');
CREATE TYPE "DifficultyLevel" AS ENUM ('BEGINNER', 'INTERMEDIATE', 'ADVANCED');
CREATE TYPE "SubscriptionTier" AS ENUM ('FREE', 'PLUS', 'PRO');
CREATE TYPE "ContentStatus" AS ENUM ('DRAFT', 'IN_REVIEW', 'APPROVED', 'PUBLISHED', 'ARCHIVED');
CREATE TYPE "ProgressStatus" AS ENUM ('NOT_STARTED', 'IN_PROGRESS', 'COMPLETED');

CREATE TABLE "Subjects" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "slug" TEXT NOT NULL,
    "title_i18n" JSONB NOT NULL,
    "description_i18n" JSONB NOT NULL,
    "icon_key" TEXT NOT NULL,
    "color_hex" TEXT NOT NULL,
    "supported_contexts" "LearningContextType"[] NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT "Subjects_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Subjects_slug_key" ON "Subjects"("slug");
CREATE INDEX "Subjects_is_active_sort_order_idx" ON "Subjects"("is_active", "sort_order");

CREATE TABLE "Curricula" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "code" TEXT NOT NULL,
    "name_i18n" JSONB NOT NULL,
    "context_type" "LearningContextType" NOT NULL,
    "region_code" TEXT NOT NULL DEFAULT 'IN',
    "authority" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    CONSTRAINT "Curricula_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Curricula_code_key" ON "Curricula"("code");
CREATE INDEX "Curricula_context_type_is_active_idx" ON "Curricula"("context_type", "is_active");

CREATE TABLE "Courses" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "subject_id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "title_i18n" JSONB NOT NULL,
    "summary_i18n" JSONB NOT NULL,
    "context_type" "LearningContextType" NOT NULL,
    "difficulty" "DifficultyLevel" NOT NULL DEFAULT 'BEGINNER',
    "required_tier" "SubscriptionTier" NOT NULL DEFAULT 'FREE',
    "status" "ContentStatus" NOT NULL DEFAULT 'DRAFT',
    "version" INTEGER NOT NULL DEFAULT 1,
    "published_at" TIMESTAMPTZ(6),
    "thumbnail_key" TEXT,
    CONSTRAINT "Courses_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Courses_slug_key" ON "Courses"("slug");
CREATE INDEX "Courses_context_type_subject_id_status_idx" ON "Courses"("context_type", "subject_id", "status");

CREATE TABLE "Chapters" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "course_id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "title_i18n" JSONB NOT NULL,
    "sort_order" INTEGER NOT NULL,
    "estimated_minutes" INTEGER NOT NULL DEFAULT 15,
    "status" "ContentStatus" NOT NULL DEFAULT 'PUBLISHED',
    CONSTRAINT "Chapters_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Chapters_course_id_slug_key" ON "Chapters"("course_id", "slug");
CREATE INDEX "Chapters_course_id_sort_order_idx" ON "Chapters"("course_id", "sort_order");

CREATE TABLE "Lessons" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "chapter_id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "title_i18n" JSONB NOT NULL,
    "summary_i18n" JSONB NOT NULL,
    "primary_modality" "LearningModality" NOT NULL,
    "estimated_minutes" INTEGER NOT NULL DEFAULT 10,
    "supports_3d" BOOLEAN NOT NULL DEFAULT false,
    "supports_ar" BOOLEAN NOT NULL DEFAULT false,
    "supports_simulation" BOOLEAN NOT NULL DEFAULT false,
    "experience_slug" TEXT,
    "simulation_slug" TEXT,
    "required_tier" "SubscriptionTier" NOT NULL DEFAULT 'FREE',
    "status" "ContentStatus" NOT NULL DEFAULT 'PUBLISHED',
    "sort_order" INTEGER NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    CONSTRAINT "Lessons_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Lessons_chapter_id_slug_key" ON "Lessons"("chapter_id", "slug");
CREATE INDEX "Lessons_chapter_id_sort_order_idx" ON "Lessons"("chapter_id", "sort_order");

CREATE TABLE "CurriculumMappings" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "curriculum_id" UUID NOT NULL,
    "course_id" UUID,
    "lesson_id" UUID,
    "external_standard_code" TEXT,
    "notes" TEXT,
    CONSTRAINT "CurriculumMappings_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "CurriculumMappings_curriculum_id_course_id_key" ON "CurriculumMappings"("curriculum_id", "course_id");
CREATE UNIQUE INDEX "CurriculumMappings_curriculum_id_lesson_id_key" ON "CurriculumMappings"("curriculum_id", "lesson_id");

CREATE TABLE "Enrollments" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "learner_profile_id" UUID NOT NULL,
    "course_id" UUID NOT NULL,
    "context_id" UUID,
    "enrolled_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_accessed_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Enrollments_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Enrollments_learner_profile_id_course_id_key" ON "Enrollments"("learner_profile_id", "course_id");
CREATE INDEX "Enrollments_learner_profile_id_last_accessed_at_idx" ON "Enrollments"("learner_profile_id", "last_accessed_at");

CREATE TABLE "LearningProgress" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "learner_profile_id" UUID NOT NULL,
    "lesson_id" UUID NOT NULL,
    "status" "ProgressStatus" NOT NULL DEFAULT 'NOT_STARTED',
    "percent_complete" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "time_spent_seconds" INTEGER NOT NULL DEFAULT 0,
    "last_position_state" JSONB,
    "completed_at" TIMESTAMPTZ(6),
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    CONSTRAINT "LearningProgress_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "LearningProgress_learner_profile_id_lesson_id_key" ON "LearningProgress"("learner_profile_id", "lesson_id");
CREATE INDEX "LearningProgress_learner_profile_id_updated_at_idx" ON "LearningProgress"("learner_profile_id", "updated_at");

-- Foreign Keys
ALTER TABLE "Courses" ADD CONSTRAINT "Courses_subject_id_fkey" FOREIGN KEY ("subject_id") REFERENCES "Subjects"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Chapters" ADD CONSTRAINT "Chapters_course_id_fkey" FOREIGN KEY ("course_id") REFERENCES "Courses"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Lessons" ADD CONSTRAINT "Lessons_chapter_id_fkey" FOREIGN KEY ("chapter_id") REFERENCES "Chapters"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CurriculumMappings" ADD CONSTRAINT "CurriculumMappings_curriculum_id_fkey" FOREIGN KEY ("curriculum_id") REFERENCES "Curricula"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CurriculumMappings" ADD CONSTRAINT "CurriculumMappings_course_id_fkey" FOREIGN KEY ("course_id") REFERENCES "Courses"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CurriculumMappings" ADD CONSTRAINT "CurriculumMappings_lesson_id_fkey" FOREIGN KEY ("lesson_id") REFERENCES "Lessons"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Enrollments" ADD CONSTRAINT "Enrollments_learner_profile_id_fkey" FOREIGN KEY ("learner_profile_id") REFERENCES "LearnerProfiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Enrollments" ADD CONSTRAINT "Enrollments_course_id_fkey" FOREIGN KEY ("course_id") REFERENCES "Courses"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Enrollments" ADD CONSTRAINT "Enrollments_context_id_fkey" FOREIGN KEY ("context_id") REFERENCES "LearningContexts"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "LearningProgress" ADD CONSTRAINT "LearningProgress_learner_profile_id_fkey" FOREIGN KEY ("learner_profile_id") REFERENCES "LearnerProfiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "LearningProgress" ADD CONSTRAINT "LearningProgress_lesson_id_fkey" FOREIGN KEY ("lesson_id") REFERENCES "Lessons"("id") ON DELETE CASCADE ON UPDATE CASCADE;
