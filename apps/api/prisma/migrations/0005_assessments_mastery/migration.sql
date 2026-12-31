-- Sprint 6: Graded Assessments, Questions, Attempts & Concept Mastery Records

CREATE TYPE "AssessmentType" AS ENUM ('LESSON_QUIZ', 'CHAPTER_CHECK', 'DIAGNOSTIC');
CREATE TYPE "QuestionType" AS ENUM ('MCQ', 'TRUE_FALSE');

CREATE TABLE "Assessments" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "slug" TEXT NOT NULL,
  "lesson_slug" TEXT,
  "experience_slug" TEXT,
  "subject_slug" TEXT NOT NULL,
  "context_type" "LearningContextType" NOT NULL,
  "assessment_type" "AssessmentType" NOT NULL DEFAULT 'LESSON_QUIZ',
  "title_i18n" JSONB NOT NULL,
  "description_i18n" JSONB NOT NULL,
  "passing_percent" INTEGER NOT NULL DEFAULT 60,
  "estimated_minutes" INTEGER NOT NULL DEFAULT 5,
  "status" "ContentStatus" NOT NULL DEFAULT 'PUBLISHED',
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Assessments_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Assessments_slug_key" ON "Assessments"("slug");
CREATE INDEX "Assessments_context_type_subject_slug_status_idx"
  ON "Assessments"("context_type", "subject_slug", "status");
CREATE INDEX "Assessments_lesson_slug_idx" ON "Assessments"("lesson_slug");

CREATE TABLE "Questions" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "assessment_id" UUID NOT NULL,
  "question_key" TEXT NOT NULL,
  "concept_key" TEXT NOT NULL,
  "question_type" "QuestionType" NOT NULL DEFAULT 'MCQ',
  "prompt_i18n" JSONB NOT NULL,
  "options_i18n" JSONB NOT NULL,
  "correct_index" INTEGER NOT NULL,
  "explanation_i18n" JSONB NOT NULL,
  "difficulty" "DifficultyLevel" NOT NULL DEFAULT 'BEGINNER',
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT "Questions_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Questions_assessment_id_fkey"
    FOREIGN KEY ("assessment_id") REFERENCES "Assessments"("id")
    ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "Questions_assessment_id_question_key_key"
  ON "Questions"("assessment_id", "question_key");
CREATE INDEX "Questions_assessment_id_sort_order_idx"
  ON "Questions"("assessment_id", "sort_order");

CREATE TABLE "AssessmentAttempts" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "assessment_id" UUID NOT NULL,
  "learner_profile_id" UUID NOT NULL,
  "score_percent" INTEGER NOT NULL,
  "correct_count" INTEGER NOT NULL,
  "total_count" INTEGER NOT NULL,
  "passed" BOOLEAN NOT NULL,
  "answers_json" JSONB NOT NULL,
  "concept_feedback_json" JSONB NOT NULL,
  "submitted_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AssessmentAttempts_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "AssessmentAttempts_assessment_id_fkey"
    FOREIGN KEY ("assessment_id") REFERENCES "Assessments"("id")
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "AssessmentAttempts_learner_profile_id_fkey"
    FOREIGN KEY ("learner_profile_id") REFERENCES "LearnerProfiles"("id")
    ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "AssessmentAttempts_learner_profile_id_submitted_at_idx"
  ON "AssessmentAttempts"("learner_profile_id", "submitted_at");
CREATE INDEX "AssessmentAttempts_assessment_id_learner_profile_id_idx"
  ON "AssessmentAttempts"("assessment_id", "learner_profile_id");

CREATE TABLE "MasteryRecords" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "learner_profile_id" UUID NOT NULL,
  "concept_key" TEXT NOT NULL,
  "concept_label_i18n" JSONB NOT NULL,
  "subject_slug" TEXT NOT NULL,
  "context_type" "LearningContextType" NOT NULL,
  "experience_slug" TEXT,
  "mastery_score" INTEGER NOT NULL,
  "attempt_count" INTEGER NOT NULL DEFAULT 0,
  "correct_count" INTEGER NOT NULL DEFAULT 0,
  "last_practiced_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "MasteryRecords_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "MasteryRecords_learner_profile_id_fkey"
    FOREIGN KEY ("learner_profile_id") REFERENCES "LearnerProfiles"("id")
    ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "MasteryRecords_learner_profile_id_concept_key_key"
  ON "MasteryRecords"("learner_profile_id", "concept_key");
CREATE INDEX "MasteryRecords_learner_profile_id_subject_slug_idx"
  ON "MasteryRecords"("learner_profile_id", "subject_slug");
