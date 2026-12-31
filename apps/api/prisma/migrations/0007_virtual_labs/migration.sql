-- Sprint 9: Deterministic Virtual Labs & Simulation Session Persistence

CREATE TYPE "SimulationDomain" AS ENUM ('PHYSICS', 'CHEMISTRY', 'ENGINEERING');

CREATE TABLE "Simulations" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "slug" TEXT NOT NULL,
  "version" INTEGER NOT NULL DEFAULT 1,
  "domain" "SimulationDomain" NOT NULL,
  "subject_slug" TEXT NOT NULL,
  "recommended_contexts" "LearningContextType"[] NOT NULL,
  "title_i18n" JSONB NOT NULL,
  "description_i18n" JSONB NOT NULL,
  "formula_display" TEXT NOT NULL,
  "safety_note_i18n" JSONB NOT NULL,
  "observation_prompt_i18n" JSONB NOT NULL,
  "inputs_json" JSONB NOT NULL,
  "outputs_json" JSONB NOT NULL,
  "status" "ContentStatus" NOT NULL DEFAULT 'PUBLISHED',
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Simulations_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Simulations_slug_key" ON "Simulations"("slug");
CREATE INDEX "Simulations_domain_status_idx" ON "Simulations"("domain", "status");

CREATE TABLE "SimulationSessions" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "simulation_id" UUID NOT NULL,
  "learner_profile_id" UUID NOT NULL,
  "inputs_json" JSONB NOT NULL,
  "computed_outputs_json" JSONB NOT NULL,
  "warning_message" TEXT,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "SimulationSessions_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "SimulationSessions_simulation_id_fkey"
    FOREIGN KEY ("simulation_id") REFERENCES "Simulations"("id")
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "SimulationSessions_learner_profile_id_fkey"
    FOREIGN KEY ("learner_profile_id") REFERENCES "LearnerProfiles"("id")
    ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "SimulationSessions_learner_profile_id_created_at_idx"
  ON "SimulationSessions"("learner_profile_id", "created_at");
