-- Enable required PostgreSQL extensions
CREATE EXTENSION IF NOT EXISTS "vector";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Enums
CREATE TYPE "UserRole" AS ENUM ('LEARNER', 'GUARDIAN', 'AUTHOR', 'REVIEWER', 'ADMIN');
CREATE TYPE "UserStatus" AS ENUM ('ACTIVE', 'SUSPENDED', 'DELETED_PENDING');
CREATE TYPE "LearningContextType" AS ENUM ('SCHOOL', 'COLLEGE', 'PROFESSIONAL');
CREATE TYPE "ConsentType" AS ENUM ('TERMS', 'PRIVACY', 'MINOR_GUARDIAN', 'ANALYTICS', 'VOICE_PROCESSING');
CREATE TYPE "RetrievalSourceType" AS ENUM ('LESSON', 'EXPERIENCE_COMPONENT', 'SIMULATION_GUIDE', 'GLOSSARY');

-- Core Users table
CREATE TABLE "Users" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "email" TEXT,
    "phone_e164" TEXT,
    "password_hash" TEXT,
    "role" "UserRole" NOT NULL DEFAULT 'LEARNER',
    "status" "UserStatus" NOT NULL DEFAULT 'ACTIVE',
    "date_of_birth_year" INTEGER,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    "deleted_at" TIMESTAMPTZ(6),
    CONSTRAINT "Users_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "Users_email_or_phone_check" CHECK ("email" IS NOT NULL OR "phone_e164" IS NOT NULL)
);

CREATE UNIQUE INDEX "Users_email_key" ON "Users"("email");
CREATE UNIQUE INDEX "Users_phone_e164_key" ON "Users"("phone_e164");

-- Core LearnerProfiles table
CREATE TABLE "LearnerProfiles" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "display_name" TEXT NOT NULL,
    "preferred_language" TEXT NOT NULL DEFAULT 'en',
    "active_context_id" UUID,
    "daily_goal_minutes" INTEGER NOT NULL DEFAULT 15,
    "streak_count" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    CONSTRAINT "LearnerProfiles_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "LearnerProfiles_user_id_idx" ON "LearnerProfiles"("user_id");

-- Core LearningContexts table (supports School, College & Professional under one user)
CREATE TABLE "LearningContexts" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "learner_profile_id" UUID NOT NULL,
    "context_type" "LearningContextType" NOT NULL,
    "label" TEXT NOT NULL,
    "board_or_university" TEXT,
    "grade_or_semester" TEXT,
    "stream_or_role" TEXT,
    "preferred_language" TEXT NOT NULL DEFAULT 'en',
    "metadata_json" JSONB,
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    CONSTRAINT "LearningContexts_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "LearningContexts_learner_profile_id_idx" ON "LearningContexts"("learner_profile_id");
CREATE UNIQUE INDEX "LearningContexts_learner_profile_id_context_type_label_key" ON "LearningContexts"("learner_profile_id", "context_type", "label");

-- Auditable UserConsents ledger (DPDP minor consent & voice/analytics flags)
CREATE TABLE "UserConsents" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "user_id" UUID NOT NULL,
    "consent_type" "ConsentType" NOT NULL,
    "version" TEXT NOT NULL,
    "granted" BOOLEAN NOT NULL,
    "guardian_contact" TEXT,
    "granted_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revoked_at" TIMESTAMPTZ(6),
    "ip_hash" TEXT,
    CONSTRAINT "UserConsents_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "UserConsents_user_id_consent_type_idx" ON "UserConsents"("user_id", "consent_type");

-- Vector retrieval table for approved grounded RAG
CREATE TABLE "AIRetrievalChunks" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "source_type" "RetrievalSourceType" NOT NULL,
    "source_id" UUID NOT NULL,
    "context_type" "LearningContextType",
    "language" TEXT NOT NULL DEFAULT 'en',
    "approved_version" INTEGER NOT NULL,
    "chunk_text" TEXT NOT NULL,
    "metadata_json" JSONB,
    "embedding" vector(1536) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AIRetrievalChunks_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "AIRetrievalChunks_language_context_type_is_active_idx" ON "AIRetrievalChunks"("language", "context_type", "is_active");
CREATE INDEX "AIRetrievalChunks_embedding_hnsw_idx" ON "AIRetrievalChunks" USING hnsw ("embedding" vector_cosine_ops);

-- Foreign Keys
ALTER TABLE "LearnerProfiles" ADD CONSTRAINT "LearnerProfiles_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "Users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "LearningContexts" ADD CONSTRAINT "LearningContexts_learner_profile_id_fkey" FOREIGN KEY ("learner_profile_id") REFERENCES "LearnerProfiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "LearnerProfiles" ADD CONSTRAINT "LearnerProfiles_active_context_id_fkey" FOREIGN KEY ("active_context_id") REFERENCES "LearningContexts"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "UserConsents" ADD CONSTRAINT "UserConsents_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "Users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
