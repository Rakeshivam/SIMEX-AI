-- Sprint 8: Privacy-safe Markerless AR Session Telemetry (Metadata Only; Zero Camera Frames)

CREATE TYPE "ArPlatform" AS ENUM ('ANDROID', 'IOS', 'WEB_HANDOFF');
CREATE TYPE "ArSessionOutcome" AS ENUM (
  'ACTIVE',
  'COMPLETED',
  'FALLBACK_3D',
  'PERMISSION_DENIED',
  'UNSUPPORTED',
  'ERROR'
);

CREATE TABLE "ArSessions" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "learner_profile_id" UUID NOT NULL,
  "experience_slug" TEXT NOT NULL,
  "platform" "ArPlatform" NOT NULL,
  "device_tier" "AssetQualityTier" NOT NULL DEFAULT 'MEDIUM',
  "ar_supported" BOOLEAN NOT NULL,
  "fallback_to_3d" BOOLEAN NOT NULL DEFAULT false,
  "outcome" "ArSessionOutcome" NOT NULL DEFAULT 'ACTIVE',
  "planes_detected" INTEGER NOT NULL DEFAULT 0,
  "components_selected_count" INTEGER NOT NULL DEFAULT 0,
  "duration_seconds" INTEGER NOT NULL DEFAULT 0,
  "tracking_failure_reasons" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "started_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "ended_at" TIMESTAMPTZ(6),
  CONSTRAINT "ArSessions_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ArSessions_learner_profile_id_fkey"
    FOREIGN KEY ("learner_profile_id") REFERENCES "LearnerProfiles"("id")
    ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "ArSessions_learner_profile_id_started_at_idx"
  ON "ArSessions"("learner_profile_id", "started_at");
CREATE INDEX "ArSessions_experience_slug_outcome_idx"
  ON "ArSessions"("experience_slug", "outcome");
