-- Sprint 11: B2C Plans (Free/Plus/Pro), Server-Side Subscriptions & Idempotent Purchases

CREATE TYPE "BillingProvider" AS ENUM ('MOCK_DEV', 'GOOGLE_PLAY', 'APPLE_IAP', 'WEB_RAZORPAY');
CREATE TYPE "SubscriptionStatus" AS ENUM ('ACTIVE', 'CANCELED', 'EXPIRED', 'PENDING');
CREATE TYPE "PurchaseStatus" AS ENUM ('VERIFIED', 'REJECTED', 'REFUNDED');

CREATE TABLE "Plans" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "code" "SubscriptionTier" NOT NULL,
  "title_i18n" JSONB NOT NULL,
  "description_i18n" JSONB NOT NULL,
  "price_inr_monthly" INTEGER NOT NULL,
  "daily_ai_quota" INTEGER NOT NULL,
  "offline_download_limit" INTEGER NOT NULL,
  "features_i18n" JSONB NOT NULL,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT "Plans_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Plans_code_key" ON "Plans"("code");

CREATE TABLE "Subscriptions" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "user_id" UUID NOT NULL,
  "plan_id" UUID NOT NULL,
  "provider" "BillingProvider" NOT NULL DEFAULT 'MOCK_DEV',
  "status" "SubscriptionStatus" NOT NULL DEFAULT 'ACTIVE',
  "current_period_start" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "current_period_end" TIMESTAMPTZ(6) NOT NULL,
  "cancel_at_period_end" BOOLEAN NOT NULL DEFAULT false,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Subscriptions_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Subscriptions_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "Users"("id")
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "Subscriptions_plan_id_fkey"
    FOREIGN KEY ("plan_id") REFERENCES "Plans"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "Subscriptions_user_id_key" ON "Subscriptions"("user_id");

CREATE TABLE "Purchases" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "user_id" UUID NOT NULL,
  "plan_code" "SubscriptionTier" NOT NULL,
  "provider" "BillingProvider" NOT NULL,
  "idempotency_key" TEXT NOT NULL,
  "external_receipt_ref" TEXT,
  "amount_inr" INTEGER NOT NULL,
  "status" "PurchaseStatus" NOT NULL DEFAULT 'VERIFIED',
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Purchases_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "Purchases_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "Users"("id")
    ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "Purchases_idempotency_key_key" ON "Purchases"("idempotency_key");
CREATE INDEX "Purchases_user_id_created_at_idx" ON "Purchases"("user_id", "created_at");
