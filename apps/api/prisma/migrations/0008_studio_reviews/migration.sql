-- Sprint 10: SIMEX AI Studio CMS Content Review & Versioned Publishing Audit Trail

CREATE TYPE "StudioEntityType" AS ENUM ('LESSON', 'EXPERIENCE', 'SIMULATION');
CREATE TYPE "ReviewDecision" AS ENUM ('SUBMITTED', 'APPROVED', 'CHANGES_REQUESTED', 'PUBLISHED');

CREATE TABLE "ContentReviews" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "entity_type" "StudioEntityType" NOT NULL,
  "entity_id" TEXT NOT NULL,
  "entity_slug" TEXT NOT NULL,
  "reviewer_user_id" UUID NOT NULL,
  "reviewer_role" "UserRole" NOT NULL,
  "decision" "ReviewDecision" NOT NULL,
  "comment" TEXT,
  "version_number" INTEGER NOT NULL DEFAULT 1,
  "rag_reindexed" BOOLEAN NOT NULL DEFAULT false,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ContentReviews_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ContentReviews_reviewer_user_id_fkey"
    FOREIGN KEY ("reviewer_user_id") REFERENCES "Users"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE INDEX "ContentReviews_entity_type_entity_id_created_at_idx"
  ON "ContentReviews"("entity_type", "entity_id", "created_at");
CREATE INDEX "ContentReviews_decision_created_at_idx"
  ON "ContentReviews"("decision", "created_at");
