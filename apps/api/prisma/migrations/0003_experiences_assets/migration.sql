-- Sprint 4 Reusable 3D/AR Experiences, Assets & Immutable Asset Versions

CREATE TYPE "AssetType" AS ENUM ('MODEL_GLB', 'TEXTURE', 'AUDIO', 'DIAGRAM', 'BUNDLE');
CREATE TYPE "AssetQualityTier" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'AR_OPTIMIZED');
CREATE TYPE "AssetCompression" AS ENUM ('NONE', 'DRACO', 'KTX2', 'DRACO_KTX2');
CREATE TYPE "ExperienceAssetRole" AS ENUM ('PRIMARY_MODEL', 'FALLBACK_MODEL', 'ENVIRONMENT', 'THUMBNAIL', 'AUDIO_GUIDE');

CREATE TABLE "Experiences" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "slug" TEXT NOT NULL,
    "title_i18n" JSONB NOT NULL,
    "description_i18n" JSONB NOT NULL,
    "primary_subject" TEXT NOT NULL,
    "recommended_contexts" "LearningContextType"[] NOT NULL,
    "supports_web_3d" BOOLEAN NOT NULL DEFAULT true,
    "supports_mobile_3d" BOOLEAN NOT NULL DEFAULT true,
    "supports_markerless_ar" BOOLEAN NOT NULL DEFAULT false,
    "default_camera_preset" JSONB NOT NULL,
    "ar_placement_config" JSONB,
    "layers_json" JSONB NOT NULL,
    "animations_json" JSONB NOT NULL,
    "component_annotations_i18n" JSONB NOT NULL,
    "status" "ContentStatus" NOT NULL DEFAULT 'PUBLISHED',
    "current_version" INTEGER NOT NULL DEFAULT 1,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    CONSTRAINT "Experiences_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Experiences_slug_key" ON "Experiences"("slug");
CREATE INDEX "Experiences_status_primary_subject_idx" ON "Experiences"("status", "primary_subject");

CREATE TABLE "Assets" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "slug" TEXT NOT NULL,
    "asset_type" "AssetType" NOT NULL,
    "license_type" TEXT NOT NULL,
    "attribution_text" TEXT,
    "owner_org" TEXT NOT NULL DEFAULT 'SIMEX AI',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Assets_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Assets_slug_key" ON "Assets"("slug");

CREATE TABLE "AssetVersions" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "asset_id" UUID NOT NULL,
    "version" INTEGER NOT NULL,
    "quality_tier" "AssetQualityTier" NOT NULL,
    "storage_key" TEXT NOT NULL,
    "cdn_url" TEXT NOT NULL,
    "mime_type" TEXT NOT NULL DEFAULT 'model/gltf-binary',
    "compression" "AssetCompression" NOT NULL DEFAULT 'DRACO_KTX2',
    "triangle_count" INTEGER NOT NULL,
    "byte_size" INTEGER NOT NULL,
    "sha256" TEXT NOT NULL,
    "is_latest" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "AssetVersions_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "AssetVersions_asset_id_version_quality_tier_key" ON "AssetVersions"("asset_id", "version", "quality_tier");
CREATE INDEX "AssetVersions_asset_id_is_latest_idx" ON "AssetVersions"("asset_id", "is_latest");

CREATE TABLE "ExperienceAssets" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "experience_id" UUID NOT NULL,
    "asset_version_id" UUID NOT NULL,
    "role" "ExperienceAssetRole" NOT NULL DEFAULT 'PRIMARY_MODEL',
    "manifest_config" JSONB,
    CONSTRAINT "ExperienceAssets_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "ExperienceAssets_experience_id_asset_version_id_role_key" ON "ExperienceAssets"("experience_id", "asset_version_id", "role");

-- Foreign Keys
ALTER TABLE "AssetVersions" ADD CONSTRAINT "AssetVersions_asset_id_fkey" FOREIGN KEY ("asset_id") REFERENCES "Assets"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ExperienceAssets" ADD CONSTRAINT "ExperienceAssets_experience_id_fkey" FOREIGN KEY ("experience_id") REFERENCES "Experiences"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ExperienceAssets" ADD CONSTRAINT "ExperienceAssets_asset_version_id_fkey" FOREIGN KEY ("asset_version_id") REFERENCES "AssetVersions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
