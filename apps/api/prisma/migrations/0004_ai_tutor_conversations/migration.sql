-- Sprint 5: AI Orchestrator, Conversations, Messages & pgvector Retrieval Chunk Key

CREATE TYPE "AiMessageRole" AS ENUM ('USER', 'ASSISTANT', 'TOOL');
CREATE TYPE "AiModelTier" AS ENUM ('FAST', 'REASONING', 'VISION');

ALTER TABLE "AIRetrievalChunks"
  ADD COLUMN IF NOT EXISTS "chunk_key" TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS "AIRetrievalChunks_chunk_key_key"
  ON "AIRetrievalChunks"("chunk_key");

CREATE INDEX IF NOT EXISTS "AIRetrievalChunks_embedding_cosine_idx"
  ON "AIRetrievalChunks"
  USING hnsw ("embedding" vector_cosine_ops);

CREATE TABLE "AIConversations" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "learner_profile_id" UUID NOT NULL,
  "context_id" UUID,
  "lesson_id" UUID,
  "experience_slug" TEXT,
  "last_component_id" TEXT,
  "title" TEXT NOT NULL,
  "language" TEXT NOT NULL DEFAULT 'en',
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AIConversations_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "AIConversations_learner_profile_id_fkey"
    FOREIGN KEY ("learner_profile_id") REFERENCES "LearnerProfiles"("id")
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "AIConversations_context_id_fkey"
    FOREIGN KEY ("context_id") REFERENCES "LearningContexts"("id")
    ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX "AIConversations_learner_profile_id_updated_at_idx"
  ON "AIConversations"("learner_profile_id", "updated_at");

CREATE TABLE "AIMessages" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "conversation_id" UUID NOT NULL,
  "role" "AiMessageRole" NOT NULL,
  "content" TEXT NOT NULL,
  "model_provider" TEXT NOT NULL DEFAULT 'mock',
  "model_id" TEXT NOT NULL DEFAULT 'simex-local-rag-v1',
  "model_tier" "AiModelTier" NOT NULL DEFAULT 'FAST',
  "citations_json" JSONB,
  "tool_calls_json" JSONB,
  "prompt_tokens" INTEGER NOT NULL DEFAULT 0,
  "completion_tokens" INTEGER NOT NULL DEFAULT 0,
  "latency_ms" INTEGER NOT NULL DEFAULT 0,
  "safety_flagged" BOOLEAN NOT NULL DEFAULT false,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AIMessages_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "AIMessages_conversation_id_fkey"
    FOREIGN KEY ("conversation_id") REFERENCES "AIConversations"("id")
    ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "AIMessages_conversation_id_created_at_idx"
  ON "AIMessages"("conversation_id", "created_at");
