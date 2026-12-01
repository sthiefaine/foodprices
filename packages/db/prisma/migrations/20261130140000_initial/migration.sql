-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "QualificationStatus" AS ENUM ('CANDIDATE', 'QUALIFIED', 'SUSPENDED');

-- CreateEnum
CREATE TYPE "QuantityDimension" AS ENUM ('MASS', 'VOLUME', 'COUNT');

-- CreateEnum
CREATE TYPE "SalesChannel" AS ENUM ('DRIVE', 'PEDESTRIAN_PICKUP', 'STORE_PICKUP', 'DELIVERY', 'SHELF');

-- CreateEnum
CREATE TYPE "RunStatus" AS ENUM ('PENDING', 'RUNNING', 'COMPLETED', 'FAILED', 'MISSED');

-- CreateEnum
CREATE TYPE "Availability" AS ENUM ('AVAILABLE', 'OUT_OF_STOCK', 'NOT_LISTED', 'UNKNOWN');

-- CreateEnum
CREATE TYPE "TechnicalStatus" AS ENUM ('SUCCESS', 'ACCESS_DENIED', 'PARSE_ERROR', 'CONTEXT_MISMATCH', 'NETWORK_ERROR', 'NOT_ATTEMPTED');

-- CreateEnum
CREATE TYPE "ReviewStatus" AS ENUM ('CANDIDATE', 'PROBABLE', 'VALIDATED', 'REJECTED');

-- CreateEnum
CREATE TYPE "PublicationStatus" AS ENUM ('PRIVATE', 'PUBLISHED', 'WITHDRAWN');

-- CreateEnum
CREATE TYPE "UnitPriceBasis" AS ENUM ('KG_NET', 'KG_DRAINED', 'L', 'ITEM');

-- CreateEnum
CREATE TYPE "SeriesFrequency" AS ENUM ('DAILY', 'WEEKLY', 'MONTHLY', 'ANNUAL');

-- CreateEnum
CREATE TYPE "CommodityKind" AS ENUM ('SPOT', 'INDEX', 'FUTURE', 'FARMGATE', 'MARKET_INDICATOR');

-- CreateEnum
CREATE TYPE "IngredientRelationship" AS ENUM ('SAME_MATERIAL', 'UPSTREAM_TRANSFORMED', 'BROAD_PROXY');

-- CreateEnum
CREATE TYPE "AdminRole" AS ENUM ('ADMIN', 'REVIEWER');

-- CreateTable
CREATE TABLE "cities" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "region" TEXT NOT NULL,
    "description" TEXT,

    CONSTRAINT "cities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "retailers" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "retailers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stores" (
    "id" TEXT NOT NULL,
    "retailer_id" TEXT NOT NULL,
    "external_store_id" TEXT NOT NULL,
    "city_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "commune" TEXT NOT NULL,
    "commune_code" TEXT,
    "address" TEXT,
    "source_url" TEXT NOT NULL,
    "phase" TEXT NOT NULL DEFAULT 'core',
    "status" "QualificationStatus" NOT NULL DEFAULT 'CANDIDATE',
    "qualification_note" TEXT,

    CONSTRAINT "stores_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sales_contexts" (
    "id" TEXT NOT NULL,
    "store_id" TEXT NOT NULL,
    "channel" "SalesChannel" NOT NULL,
    "context_key" TEXT NOT NULL,
    "source_catalogue_id" TEXT,
    "preparation_site_id" TEXT,
    "status" "QualificationStatus" NOT NULL DEFAULT 'CANDIDATE',
    "qualified_at" TIMESTAMPTZ(3),

    CONSTRAINT "sales_contexts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "comparison_families" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "criteria" JSONB NOT NULL,
    "dimension" "QuantityDimension" NOT NULL,

    CONSTRAINT "comparison_families_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "product_lines" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "family_id" TEXT NOT NULL,
    "retailer_id" TEXT,
    "name" TEXT NOT NULL,
    "brand" TEXT NOT NULL,
    "recipe" TEXT,
    "mdd" BOOLEAN NOT NULL DEFAULT false,
    "status" "QualificationStatus" NOT NULL DEFAULT 'CANDIDATE',
    "candidate_specification" JSONB NOT NULL,

    CONSTRAINT "product_lines_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pack_versions" (
    "id" TEXT NOT NULL,
    "product_line_id" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "dimension" "QuantityDimension" NOT NULL,
    "net_quantity" DECIMAL(18,6) NOT NULL,
    "drained_quantity" DECIMAL(18,6),
    "unit_count" INTEGER,
    "quantity_per_unit" DECIMAL(18,6),
    "declared_text" TEXT NOT NULL,
    "recipe_snapshot" TEXT,
    "proof_id" TEXT NOT NULL,
    "acquired_at" TIMESTAMPTZ(3) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pack_versions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "identifiers" (
    "id" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "issuer" TEXT NOT NULL DEFAULT 'GS1',

    CONSTRAINT "identifiers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "pack_identifiers" (
    "id" TEXT NOT NULL,
    "pack_version_id" TEXT NOT NULL,
    "identifier_id" TEXT NOT NULL,
    "proof_id" TEXT NOT NULL,
    "status" "ReviewStatus" NOT NULL DEFAULT 'CANDIDATE',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pack_identifiers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "offers" (
    "id" TEXT NOT NULL,
    "sales_context_id" TEXT NOT NULL,
    "external_listing_id" TEXT NOT NULL,
    "source_url" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "offers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "collection_runs" (
    "id" TEXT NOT NULL,
    "logical_key" TEXT NOT NULL,
    "connector" TEXT NOT NULL,
    "sales_context_id" TEXT NOT NULL,
    "scheduled_at" TIMESTAMPTZ(3) NOT NULL,
    "status" "RunStatus" NOT NULL DEFAULT 'PENDING',
    "expected_offers" INTEGER NOT NULL DEFAULT 0,
    "successful_offers" INTEGER NOT NULL DEFAULT 0,
    "started_at" TIMESTAMPTZ(3),
    "finished_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "collection_runs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "collection_attempts" (
    "id" TEXT NOT NULL,
    "run_id" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "parser_version" TEXT NOT NULL,
    "status" "TechnicalStatus" NOT NULL,
    "started_at" TIMESTAMPTZ(3) NOT NULL,
    "finished_at" TIMESTAMPTZ(3),
    "error_code" TEXT,

    CONSTRAINT "collection_attempts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "price_observations" (
    "id" TEXT NOT NULL,
    "run_id" TEXT NOT NULL,
    "offer_id" TEXT NOT NULL,
    "pack_version_id" TEXT,
    "proof_id" TEXT NOT NULL,
    "observed_at" TIMESTAMPTZ(3) NOT NULL,
    "acquired_at" TIMESTAMPTZ(3) NOT NULL,
    "currency" CHAR(3) NOT NULL DEFAULT 'EUR',
    "payable_minor" INTEGER,
    "regular_minor" INTEGER,
    "quantity_value" DECIMAL(18,6),
    "quantity_dimension" "QuantityDimension",
    "drained_quantity" DECIMAL(18,6),
    "quantity_raw" TEXT,
    "observed_gtin" TEXT,
    "unit_price_basis" "UnitPriceBasis",
    "source_unit_price" DECIMAL(24,10),
    "availability" "Availability" NOT NULL,
    "technical_status" "TechnicalStatus" NOT NULL,
    "normalization_version" TEXT NOT NULL,
    "is_demo" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "price_observations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "promotions" (
    "id" TEXT NOT NULL,
    "observation_id" TEXT NOT NULL,
    "mechanism" TEXT NOT NULL,
    "minimum_units" INTEGER NOT NULL DEFAULT 1,
    "immediate_minor" INTEGER,
    "loyalty_minor" INTEGER,
    "terms" JSONB NOT NULL,
    "valid_from" TIMESTAMPTZ(3),
    "valid_until" TIMESTAMPTZ(3),

    CONSTRAINT "promotions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "proofs" (
    "id" TEXT NOT NULL,
    "source_url" TEXT NOT NULL,
    "storage_key" TEXT NOT NULL,
    "sha256" CHAR(64) NOT NULL,
    "mime_type" TEXT NOT NULL,
    "size_bytes" INTEGER NOT NULL,
    "parser_version" TEXT NOT NULL,
    "acquired_at" TIMESTAMPTZ(3) NOT NULL,
    "publication_status" "PublicationStatus" NOT NULL DEFAULT 'PRIVATE',
    "license" TEXT,
    "attribution" TEXT,

    CONSTRAINT "proofs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "observation_revisions" (
    "id" TEXT NOT NULL,
    "observation_id" TEXT NOT NULL,
    "revision_number" INTEGER NOT NULL,
    "corrected_values" JSONB NOT NULL,
    "proof_id" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "actor_id" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "observation_revisions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "commodity_series" (
    "id" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "external_series_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "ingredient" TEXT NOT NULL,
    "quality" TEXT,
    "market" TEXT,
    "geography" TEXT,
    "commercial_stage" TEXT,
    "native_unit" TEXT NOT NULL,
    "currency" CHAR(3) NOT NULL,
    "frequency" "SeriesFrequency" NOT NULL,
    "kind" "CommodityKind" NOT NULL DEFAULT 'MARKET_INDICATOR',
    "source_url" TEXT NOT NULL,
    "license" TEXT,
    "license_verified_at" TIMESTAMPTZ(3),
    "qualification_status" "QualificationStatus" NOT NULL DEFAULT 'CANDIDATE',

    CONSTRAINT "commodity_series_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "commodity_publications" (
    "id" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "source_url" TEXT NOT NULL,
    "storage_key" TEXT NOT NULL,
    "sha256" CHAR(64) NOT NULL,
    "source_published_at" TIMESTAMPTZ(3),
    "acquired_at" TIMESTAMPTZ(3) NOT NULL,
    "parser_version" TEXT NOT NULL,

    CONSTRAINT "commodity_publications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "commodity_observations" (
    "id" TEXT NOT NULL,
    "series_id" TEXT NOT NULL,
    "publication_id" TEXT NOT NULL,
    "period_start" DATE NOT NULL,
    "period_end" DATE NOT NULL,
    "native_value" DECIMAL(24,10),
    "source_status" TEXT,
    "acquired_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "commodity_observations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ingredient_links" (
    "id" TEXT NOT NULL,
    "pack_version_id" TEXT NOT NULL,
    "series_id" TEXT NOT NULL,
    "proof_id" TEXT NOT NULL,
    "ingredient" TEXT NOT NULL,
    "declared_proportion" DECIMAL(8,5),
    "relationship" "IngredientRelationship" NOT NULL,
    "justification" TEXT NOT NULL,
    "status" "ReviewStatus" NOT NULL DEFAULT 'CANDIDATE',
    "valid_from" TIMESTAMPTZ(3) NOT NULL,
    "valid_until" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewer_id" TEXT,

    CONSTRAINT "ingredient_links_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "review_decisions" (
    "id" TEXT NOT NULL,
    "subject_type" TEXT NOT NULL,
    "subject_id" TEXT NOT NULL,
    "expected_revision" INTEGER NOT NULL,
    "outcome" "ReviewStatus" NOT NULL,
    "publication" "PublicationStatus" NOT NULL DEFAULT 'PRIVATE',
    "reason" TEXT NOT NULL,
    "actor_id" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "review_decisions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "outbox_events" (
    "id" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "dedupe_key" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dispatched_at" TIMESTAMPTZ(3),
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "last_error" TEXT,

    CONSTRAINT "outbox_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admin_identities" (
    "id" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "role" "AdminRole" NOT NULL,
    "disabled" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admin_identities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admin_sessions" (
    "id" TEXT NOT NULL,
    "identity_id" TEXT NOT NULL,
    "token_hash" CHAR(64) NOT NULL,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "revoked_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admin_sessions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "stores_city_id_retailer_id_idx" ON "stores"("city_id", "retailer_id");

-- CreateIndex
CREATE UNIQUE INDEX "stores_retailer_id_external_store_id_key" ON "stores"("retailer_id", "external_store_id");

-- CreateIndex
CREATE UNIQUE INDEX "sales_contexts_context_key_key" ON "sales_contexts"("context_key");

-- CreateIndex
CREATE INDEX "sales_contexts_store_id_channel_idx" ON "sales_contexts"("store_id", "channel");

-- CreateIndex
CREATE UNIQUE INDEX "product_lines_slug_key" ON "product_lines"("slug");

-- CreateIndex
CREATE INDEX "product_lines_family_id_brand_idx" ON "product_lines"("family_id", "brand");

-- CreateIndex
CREATE UNIQUE INDEX "pack_versions_product_line_id_version_key" ON "pack_versions"("product_line_id", "version");

-- CreateIndex
CREATE UNIQUE INDEX "identifiers_type_issuer_value_key" ON "identifiers"("type", "issuer", "value");

-- CreateIndex
CREATE INDEX "pack_identifiers_identifier_id_idx" ON "pack_identifiers"("identifier_id");

-- CreateIndex
CREATE UNIQUE INDEX "pack_identifiers_pack_version_id_identifier_id_proof_id_key" ON "pack_identifiers"("pack_version_id", "identifier_id", "proof_id");

-- CreateIndex
CREATE UNIQUE INDEX "offers_sales_context_id_external_listing_id_key" ON "offers"("sales_context_id", "external_listing_id");

-- CreateIndex
CREATE UNIQUE INDEX "collection_runs_logical_key_key" ON "collection_runs"("logical_key");

-- CreateIndex
CREATE INDEX "collection_runs_status_scheduled_at_idx" ON "collection_runs"("status", "scheduled_at");

-- CreateIndex
CREATE UNIQUE INDEX "collection_attempts_run_id_number_key" ON "collection_attempts"("run_id", "number");

-- CreateIndex
CREATE INDEX "price_observations_offer_id_observed_at_idx" ON "price_observations"("offer_id", "observed_at" DESC);

-- CreateIndex
CREATE INDEX "price_observations_acquired_at_idx" ON "price_observations"("acquired_at");

-- CreateIndex
CREATE UNIQUE INDEX "price_observations_run_id_offer_id_key" ON "price_observations"("run_id", "offer_id");

-- CreateIndex
CREATE INDEX "promotions_observation_id_idx" ON "promotions"("observation_id");

-- CreateIndex
CREATE INDEX "proofs_sha256_idx" ON "proofs"("sha256");

-- CreateIndex
CREATE INDEX "observation_revisions_created_at_idx" ON "observation_revisions"("created_at");

-- CreateIndex
CREATE UNIQUE INDEX "observation_revisions_observation_id_revision_number_key" ON "observation_revisions"("observation_id", "revision_number");

-- CreateIndex
CREATE UNIQUE INDEX "commodity_series_provider_external_series_id_key" ON "commodity_series"("provider", "external_series_id");

-- CreateIndex
CREATE UNIQUE INDEX "commodity_publications_provider_sha256_key" ON "commodity_publications"("provider", "sha256");

-- CreateIndex
CREATE INDEX "commodity_observations_series_id_period_start_acquired_at_idx" ON "commodity_observations"("series_id", "period_start" DESC, "acquired_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "commodity_observations_series_id_period_start_period_end_pu_key" ON "commodity_observations"("series_id", "period_start", "period_end", "publication_id");

-- CreateIndex
CREATE INDEX "ingredient_links_pack_version_id_series_id_created_at_idx" ON "ingredient_links"("pack_version_id", "series_id", "created_at");

-- CreateIndex
CREATE INDEX "review_decisions_subject_type_subject_id_created_at_idx" ON "review_decisions"("subject_type", "subject_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "review_decisions_subject_type_subject_id_expected_revision_key" ON "review_decisions"("subject_type", "subject_id", "expected_revision");

-- CreateIndex
CREATE UNIQUE INDEX "outbox_events_dedupe_key_key" ON "outbox_events"("dedupe_key");

-- CreateIndex
CREATE INDEX "outbox_events_dispatched_at_created_at_idx" ON "outbox_events"("dispatched_at", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "admin_identities_provider_subject_key" ON "admin_identities"("provider", "subject");

-- CreateIndex
CREATE UNIQUE INDEX "admin_sessions_token_hash_key" ON "admin_sessions"("token_hash");

-- CreateIndex
CREATE INDEX "admin_sessions_identity_id_expires_at_idx" ON "admin_sessions"("identity_id", "expires_at");

-- AddForeignKey
ALTER TABLE "stores" ADD CONSTRAINT "stores_retailer_id_fkey" FOREIGN KEY ("retailer_id") REFERENCES "retailers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stores" ADD CONSTRAINT "stores_city_id_fkey" FOREIGN KEY ("city_id") REFERENCES "cities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sales_contexts" ADD CONSTRAINT "sales_contexts_store_id_fkey" FOREIGN KEY ("store_id") REFERENCES "stores"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_lines" ADD CONSTRAINT "product_lines_family_id_fkey" FOREIGN KEY ("family_id") REFERENCES "comparison_families"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "product_lines" ADD CONSTRAINT "product_lines_retailer_id_fkey" FOREIGN KEY ("retailer_id") REFERENCES "retailers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pack_versions" ADD CONSTRAINT "pack_versions_product_line_id_fkey" FOREIGN KEY ("product_line_id") REFERENCES "product_lines"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pack_versions" ADD CONSTRAINT "pack_versions_proof_id_fkey" FOREIGN KEY ("proof_id") REFERENCES "proofs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pack_identifiers" ADD CONSTRAINT "pack_identifiers_pack_version_id_fkey" FOREIGN KEY ("pack_version_id") REFERENCES "pack_versions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pack_identifiers" ADD CONSTRAINT "pack_identifiers_identifier_id_fkey" FOREIGN KEY ("identifier_id") REFERENCES "identifiers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "pack_identifiers" ADD CONSTRAINT "pack_identifiers_proof_id_fkey" FOREIGN KEY ("proof_id") REFERENCES "proofs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "offers" ADD CONSTRAINT "offers_sales_context_id_fkey" FOREIGN KEY ("sales_context_id") REFERENCES "sales_contexts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "collection_runs" ADD CONSTRAINT "collection_runs_sales_context_id_fkey" FOREIGN KEY ("sales_context_id") REFERENCES "sales_contexts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "collection_attempts" ADD CONSTRAINT "collection_attempts_run_id_fkey" FOREIGN KEY ("run_id") REFERENCES "collection_runs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "price_observations" ADD CONSTRAINT "price_observations_run_id_fkey" FOREIGN KEY ("run_id") REFERENCES "collection_runs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "price_observations" ADD CONSTRAINT "price_observations_offer_id_fkey" FOREIGN KEY ("offer_id") REFERENCES "offers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "price_observations" ADD CONSTRAINT "price_observations_pack_version_id_fkey" FOREIGN KEY ("pack_version_id") REFERENCES "pack_versions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "price_observations" ADD CONSTRAINT "price_observations_proof_id_fkey" FOREIGN KEY ("proof_id") REFERENCES "proofs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "promotions" ADD CONSTRAINT "promotions_observation_id_fkey" FOREIGN KEY ("observation_id") REFERENCES "price_observations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "observation_revisions" ADD CONSTRAINT "observation_revisions_observation_id_fkey" FOREIGN KEY ("observation_id") REFERENCES "price_observations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "observation_revisions" ADD CONSTRAINT "observation_revisions_proof_id_fkey" FOREIGN KEY ("proof_id") REFERENCES "proofs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commodity_observations" ADD CONSTRAINT "commodity_observations_series_id_fkey" FOREIGN KEY ("series_id") REFERENCES "commodity_series"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "commodity_observations" ADD CONSTRAINT "commodity_observations_publication_id_fkey" FOREIGN KEY ("publication_id") REFERENCES "commodity_publications"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ingredient_links" ADD CONSTRAINT "ingredient_links_pack_version_id_fkey" FOREIGN KEY ("pack_version_id") REFERENCES "pack_versions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ingredient_links" ADD CONSTRAINT "ingredient_links_series_id_fkey" FOREIGN KEY ("series_id") REFERENCES "commodity_series"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ingredient_links" ADD CONSTRAINT "ingredient_links_proof_id_fkey" FOREIGN KEY ("proof_id") REFERENCES "proofs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admin_sessions" ADD CONSTRAINT "admin_sessions_identity_id_fkey" FOREIGN KEY ("identity_id") REFERENCES "admin_identities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Business invariants are database-level: retries, tools and future importers
-- must obey the same rules as the TypeScript normalization pipeline.
ALTER TABLE "pack_versions"
  ADD CONSTRAINT "pack_content_positive" CHECK ("net_quantity" > 0),
  ADD CONSTRAINT "pack_drained_mass" CHECK ("drained_quantity" IS NULL OR ("dimension" = 'MASS' AND "drained_quantity" > 0 AND "drained_quantity" <= "net_quantity")),
  ADD CONSTRAINT "pack_units_positive" CHECK ("unit_count" IS NULL OR "unit_count" > 0),
  ADD CONSTRAINT "pack_each_positive" CHECK ("quantity_per_unit" IS NULL OR "quantity_per_unit" > 0),
  ADD CONSTRAINT "pack_multipack_consistent" CHECK ("unit_count" IS NULL OR "quantity_per_unit" IS NULL OR "net_quantity" = "unit_count" * "quantity_per_unit"),
  ADD CONSTRAINT "pack_version_positive" CHECK ("version" > 0);

ALTER TABLE "identifiers"
  ADD CONSTRAINT "gtin_shape" CHECK ("type" <> 'GTIN' OR "value" ~ '^([0-9]{8}|[0-9]{12}|[0-9]{13}|[0-9]{14})$');

ALTER TABLE "collection_runs"
  ADD CONSTRAINT "run_counts_nonnegative" CHECK ("expected_offers" >= 0 AND "successful_offers" >= 0 AND "successful_offers" <= "expected_offers"),
  ADD CONSTRAINT "run_finished_after_start" CHECK ("finished_at" IS NULL OR "started_at" IS NULL OR "finished_at" >= "started_at");

ALTER TABLE "collection_attempts" ADD CONSTRAINT "attempt_number_positive" CHECK ("number" > 0);

ALTER TABLE "price_observations"
  ADD CONSTRAINT "observation_no_demo_data" CHECK ("is_demo" = FALSE),
  ADD CONSTRAINT "observation_price_nonnegative" CHECK (("payable_minor" IS NULL OR "payable_minor" >= 0) AND ("regular_minor" IS NULL OR "regular_minor" >= 0)),
  ADD CONSTRAINT "observation_quantity_positive" CHECK ("quantity_value" IS NULL OR "quantity_value" > 0),
  ADD CONSTRAINT "observation_dimension_pair" CHECK (("quantity_value" IS NULL) = ("quantity_dimension" IS NULL)),
  ADD CONSTRAINT "observation_drained_mass" CHECK ("drained_quantity" IS NULL OR ("quantity_dimension" IS NOT NULL AND "quantity_value" IS NOT NULL AND "quantity_dimension" = 'MASS' AND "drained_quantity" > 0 AND "drained_quantity" <= "quantity_value")),
  ADD CONSTRAINT "observation_currency" CHECK ("currency" ~ '^[A-Z]{3}$'),
  ADD CONSTRAINT "observation_success_content" CHECK ("technical_status" <> 'SUCCESS' OR "availability" <> 'AVAILABLE' OR ("payable_minor" IS NOT NULL AND "quantity_value" IS NOT NULL AND "pack_version_id" IS NOT NULL)),
  ADD CONSTRAINT "observation_basis_dimension" CHECK ("unit_price_basis" IS NULL OR ("quantity_dimension" IS NOT NULL AND (("unit_price_basis" IN ('KG_NET', 'KG_DRAINED') AND "quantity_dimension" = 'MASS') OR ("unit_price_basis" = 'L' AND "quantity_dimension" = 'VOLUME') OR ("unit_price_basis" = 'ITEM' AND "quantity_dimension" = 'COUNT')))),
  ADD CONSTRAINT "observation_egoutte_known" CHECK ("unit_price_basis" IS DISTINCT FROM 'KG_DRAINED' OR "drained_quantity" IS NOT NULL);

ALTER TABLE "promotions"
  ADD CONSTRAINT "promotion_units_positive" CHECK ("minimum_units" > 0),
  ADD CONSTRAINT "promotion_amounts_nonnegative" CHECK (("immediate_minor" IS NULL OR "immediate_minor" >= 0) AND ("loyalty_minor" IS NULL OR "loyalty_minor" >= 0)),
  ADD CONSTRAINT "promotion_period_order" CHECK ("valid_until" IS NULL OR "valid_from" IS NULL OR "valid_until" >= "valid_from");

ALTER TABLE "proofs"
  ADD CONSTRAINT "proof_sha256" CHECK ("sha256" ~ '^[0-9a-f]{64}$'),
  ADD CONSTRAINT "proof_size_positive" CHECK ("size_bytes" > 0),
  ADD CONSTRAINT "proof_relative_storage" CHECK ("storage_key" <> '' AND "storage_key" NOT LIKE '/%' AND "storage_key" !~ '(^|/)[.][.](/|$)');

ALTER TABLE "observation_revisions" ADD CONSTRAINT "revision_number_positive" CHECK ("revision_number" > 0);
ALTER TABLE "commodity_publications" ADD CONSTRAINT "publication_sha256" CHECK ("sha256" ~ '^[0-9a-f]{64}$');
ALTER TABLE "commodity_series" ADD CONSTRAINT "commodity_currency" CHECK ("currency" ~ '^[A-Z]{3}$');
ALTER TABLE "commodity_observations" ADD CONSTRAINT "commodity_period_order" CHECK ("period_end" >= "period_start");
ALTER TABLE "ingredient_links"
  ADD CONSTRAINT "ingredient_proportion_range" CHECK ("declared_proportion" IS NULL OR ("declared_proportion" >= 0 AND "declared_proportion" <= 100)),
  ADD CONSTRAINT "ingredient_period_order" CHECK ("valid_until" IS NULL OR "valid_until" >= "valid_from");
ALTER TABLE "review_decisions" ADD CONSTRAINT "review_revision_nonnegative" CHECK ("expected_revision" >= 0);
ALTER TABLE "outbox_events" ADD CONSTRAINT "outbox_attempts_nonnegative" CHECK ("attempts" >= 0);
ALTER TABLE "admin_sessions" ADD CONSTRAINT "session_hash_sha256" CHECK ("token_hash" ~ '^[0-9a-f]{64}$');

-- Prevent a valid price from being attached to another store's scheduled run.
CREATE FUNCTION foodprices_assert_observation_context() RETURNS trigger
LANGUAGE plpgsql AS $$
DECLARE run_context text; offer_context text;
BEGIN
  SELECT sales_context_id INTO run_context FROM collection_runs WHERE id = NEW.run_id;
  SELECT sales_context_id INTO offer_context FROM offers WHERE id = NEW.offer_id;
  IF run_context IS DISTINCT FROM offer_context THEN
    RAISE EXCEPTION 'Observation run and offer contexts differ' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER price_observation_context
BEFORE INSERT ON price_observations
FOR EACH ROW EXECUTE FUNCTION foodprices_assert_observation_context();

-- Historical facts and decisions are immutable. Operational entities (runs,
-- sessions, outbox dispatch state, catalogue qualification) remain mutable.
CREATE FUNCTION foodprices_reject_history_change() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Historical rows are append-only; create a revision or decision instead'
    USING ERRCODE = '55000';
END;
$$;

DO $$
DECLARE relation_name text;
BEGIN
  FOREACH relation_name IN ARRAY ARRAY[
    'pack_versions', 'pack_identifiers', 'price_observations', 'promotions',
    'proofs', 'observation_revisions', 'commodity_publications',
    'commodity_observations', 'ingredient_links', 'review_decisions'
  ] LOOP
    EXECUTE format(
      'CREATE TRIGGER %I BEFORE UPDATE OR DELETE ON %I FOR EACH ROW EXECUTE FUNCTION foodprices_reject_history_change()',
      relation_name || '_append_only', relation_name
    );
  END LOOP;
END;
$$;
