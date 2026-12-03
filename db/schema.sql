-- ============================================================================
-- Universal Capability Graph & Compliance-as-Code Schema (v3.0)
-- Target Engine: Azure Database for PostgreSQL Flexible Server
-- Extensions: Apache AGE (openCypher Graph) + pgvector + uuid-ossp
-- Legal & Editorial Design:
--   1. Source Policy Registry gates EVERY crawler/agent before ingestion.
--   2. Facts-Only Storage: Public tables store structured facts, NEVER copied prose.
--   3. 3-Class Pricing Privacy: public_list | vendor_attested | quote_only_private.
--   4. Tiered Vendor Scaling (Tier A Deep / Tier B Agent / Tier C Directory + Demand).
--   5. Verification Badges & Auditable Dispute/Objection Workflow.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "vector";
CREATE EXTENSION IF NOT EXISTS "age";

-- Initialize Apache AGE capability graph namespace (run after shared_preload_libraries='AGE')
-- LOAD 'age';
-- SET search_path = ag_catalog, "$user", public;
-- SELECT create_graph('ecosystem_capability_graph');

-- 1. SOURCE POLICY REGISTRY ("Compliance-as-Code" — No agent runs without an active policy)
CREATE TABLE IF NOT EXISTS source_policy_registry (
    vendor_slug VARCHAR(64) PRIMARY KEY,
    vendor_legal_name VARCHAR(255) NOT NULL,
    allowed_domains TEXT[] NOT NULL,
    source_type VARCHAR(32) NOT NULL CHECK (source_type IN (
        'official_api',
        'official_mcp',
        'official_csv',
        'docs_html',
        'vendor_portal_submission'
    )),
    robots_txt_crawl_allowed BOOLEAN NOT NULL DEFAULT FALSE,
    tos_reviewed BOOLEAN NOT NULL DEFAULT FALSE,
    content_usage_policy VARCHAR(24) NOT NULL DEFAULT 'facts_only' CHECK (content_usage_policy IN (
        'facts_only',
        'short_citation_allowed',
        'metadata_link_only'
    )),
    pricing_visibility_class VARCHAR(24) NOT NULL DEFAULT 'quote_only_private' CHECK (pricing_visibility_class IN (
        'public_list',
        'vendor_approved',
        'quote_only_private'
    )),
    trademark_logo_permission BOOLEAN NOT NULL DEFAULT FALSE,   -- Name-only nominative reference unless TRUE
    coverage_tier CHAR(1) NOT NULL DEFAULT 'C' CHECK (coverage_tier IN ('A', 'B', 'C')),
    freshness_sla_days INTEGER NOT NULL DEFAULT 30,
    responsible_editor VARCHAR(128) NOT NULL,
    last_policy_review_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Functional Domains (Category-by-Category Expansion Skeleton)
CREATE TABLE IF NOT EXISTS ecosystem_domains (
    slug VARCHAR(64) PRIMARY KEY,
    name_tr VARCHAR(255) NOT NULL,
    name_en VARCHAR(255) NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0
);

-- 3. Official Microsoft 620+ SKUs & 796+ Service Plan Graph
CREATE TABLE IF NOT EXISTS microsoft_official_skus (
    sku_guid UUID NOT NULL,
    string_id VARCHAR(128) NOT NULL,
    product_display_name VARCHAR(512) NOT NULL,
    commercial_family VARCHAR(32),
    is_addon BOOLEAN NOT NULL DEFAULT FALSE,
    max_org_seats INTEGER,
    public_list_price_usd NUMERIC(8, 2),
    price_currency CHAR(3) DEFAULT 'USD',
    price_region VARCHAR(32) DEFAULT 'US-Commercial',
    price_effective_date DATE,
    official_doc_url TEXT NOT NULL CHECK (official_doc_url LIKE 'https://%'),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (sku_guid, string_id)
);

CREATE TABLE IF NOT EXISTS microsoft_service_plans (
    service_plan_id UUID PRIMARY KEY,
    service_plan_code VARCHAR(128) NOT NULL,
    friendly_name VARCHAR(512) NOT NULL
);

CREATE TABLE IF NOT EXISTS microsoft_sku_service_plans (
    sku_guid UUID NOT NULL,
    string_id VARCHAR(128) NOT NULL,
    service_plan_id UUID NOT NULL REFERENCES microsoft_service_plans(service_plan_id) ON DELETE CASCADE,
    PRIMARY KEY (sku_guid, string_id, service_plan_id),
    FOREIGN KEY (sku_guid, string_id) REFERENCES microsoft_official_skus(sku_guid, string_id) ON DELETE CASCADE
);

-- 4. Canonical Capability Ontology (300 -> 1,000+ Nodes)
CREATE TABLE IF NOT EXISTS capabilities (
    id VARCHAR(96) PRIMARY KEY,
    parent_capability_id VARCHAR(96) REFERENCES capabilities(id),
    domain_slug VARCHAR(64) NOT NULL REFERENCES ecosystem_domains(slug),
    name_tr VARCHAR(255) NOT NULL,
    name_en VARCHAR(255) NOT NULL,
    description_tr TEXT NOT NULL,
    description_en TEXT NOT NULL
);

-- 5. Ecosystem ISV Products (Tier A Deep / Tier B Auto / Tier C Directory + Demand Signal)
CREATE TABLE IF NOT EXISTS ecosystem_products (
    id VARCHAR(80) PRIMARY KEY,
    vendor_slug VARCHAR(64) NOT NULL REFERENCES source_policy_registry(vendor_slug),
    domain_slug VARCHAR(64) NOT NULL REFERENCES ecosystem_domains(slug),
    product_name VARCHAR(255) NOT NULL,
    edition_or_module VARCHAR(128),
    coverage_tier CHAR(1) NOT NULL DEFAULT 'A' CHECK (coverage_tier IN ('A', 'B', 'C')),
    demand_signal_score INTEGER NOT NULL DEFAULT 0,             -- Auto-prioritizes Tier C/B into Tier A review queue
    relationship_to_m365 VARCHAR(32) NOT NULL CHECK (relationship_to_m365 IN (
        'replaces',
        'hybrid_overlap',
        'integrates_enhances',
        'fills_native_gap'
    )),
    m365_counterpart_sku VARCHAR(80) NOT NULL,
    public_list_price_usd NUMERIC(8, 2),                        -- NULL when pricing_visibility_class = 'quote_only_private'
    official_product_url TEXT NOT NULL CHECK (official_product_url LIKE 'https://%'),
    last_verified_date DATE NOT NULL DEFAULT CURRENT_DATE
);

-- 6. Structured Fact & Provenance Vault (Copyright-Safe: Stores Facts + Private Archive Pointer)
CREATE TABLE IF NOT EXISTS capability_facts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    subject_type VARCHAR(24) NOT NULL CHECK (subject_type IN ('m365_sku', 'ecosystem_product')),
    subject_id VARCHAR(80) NOT NULL,
    capability_id VARCHAR(96) NOT NULL REFERENCES capabilities(id) ON DELETE CASCADE,
    support_level VARCHAR(24) NOT NULL CHECK (support_level IN ('full', 'partial', 'none')),
    fact_summary_tr VARCHAR(600) NOT NULL,                      -- Concise factual synthesis; similarity-checked against source
    fact_summary_en VARCHAR(600) NOT NULL,
    verification_status VARCHAR(28) NOT NULL DEFAULT 'verified_curated' CHECK (verification_status IN (
        'verified_curated',                                     -- Dual-reviewed / MCT approved
        'auto_extracted',                                       -- Agent extracted, sampled audit
        'vendor_attested',                                      -- Submitted via Vendor Evidence Portal with proof
        'disputed_under_review'                                 -- Active dispute flagged
    )),
    confidence_score NUMERIC(4, 3) NOT NULL DEFAULT 1.000,
    official_source_url TEXT NOT NULL CHECK (official_source_url LIKE 'https://%'),
    internal_evidence_blob_uri TEXT,                            -- Restricted private Blob URI of dated snapshot
    similarity_guard_passed BOOLEAN NOT NULL DEFAULT TRUE,      -- Blocks publication if verbatim overlap threshold exceeded
    as_of_date DATE NOT NULL DEFAULT CURRENT_DATE,
    approved_by VARCHAR(128),
    UNIQUE (subject_type, subject_id, capability_id)
);

-- 7. Integration Edges (Feeds Apache AGE Graph: e.g., "CrowdStrike -> sends_alerts_to -> Microsoft Sentinel")
CREATE TABLE IF NOT EXISTS product_integration_edges (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    source_product_id VARCHAR(80) NOT NULL,
    edge_type VARCHAR(48) NOT NULL CHECK (edge_type IN (
        'integrates_via_graph_api',
        'sends_telemetry_to_sentinel',
        'enforces_entra_device_compliance',
        'honors_purview_sensitivity_labels',
        'uses_m365_backup_storage_api',
        'embeds_in_teams_workflow'
    )),
    target_microsoft_workload VARCHAR(80) NOT NULL,
    official_integration_doc_url TEXT NOT NULL CHECK (official_integration_doc_url LIKE 'https://%'),
    verified_at DATE NOT NULL DEFAULT CURRENT_DATE
);

-- 8. Auditable Dispute / Objection & Vendor Evidence Submission Workflow
CREATE TABLE IF NOT EXISTS fact_disputes_and_submissions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    fact_id UUID REFERENCES capability_facts(id) ON DELETE SET NULL,
    product_id VARCHAR(140) NOT NULL,
    submitter_role VARCHAR(32) NOT NULL CHECK (submitter_role IN ('vendor_rep', 'isv_vendor', 'mct_mvp_reviewer', 'enterprise_architect', 'enterprise_user')),
    submitter_org VARCHAR(255),
    claim_note TEXT NOT NULL CHECK (char_length(claim_note) <= 5000),
    supporting_official_url TEXT NOT NULL CHECK (supporting_official_url LIKE 'https://%'),
    status VARCHAR(32) NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'pending_review', 'triaging', 'resolved_updated', 'rejected_upheld')),
    resolution_audit_note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    resolved_at TIMESTAMPTZ
);

-- 9. Newsletter Subscribers (GDPR / KVKK compliant with one-click unsubscribe token)
CREATE TABLE IF NOT EXISTS newsletter_subscribers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(320) NOT NULL UNIQUE,
    locale VARCHAR(8) NOT NULL DEFAULT 'en',
    topics JSONB NOT NULL DEFAULT '["sku_changes","roadmap","vendors"]'::jsonb,
    unsubscribe_token VARCHAR(96) NOT NULL UNIQUE,
    status VARCHAR(24) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'unsubscribed')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    unsubscribed_at TIMESTAMPTZ,
    consent_at TIMESTAMPTZ,
    policy_version VARCHAR(32)
);

ALTER TABLE newsletter_subscribers
    ADD COLUMN IF NOT EXISTS consent_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS policy_version VARCHAR(32);

CREATE UNIQUE INDEX IF NOT EXISTS idx_newsletter_subscribers_email_lower
    ON newsletter_subscribers (LOWER(email));

-- 10. Enterprise Contact & Inquiry Submissions (routed to hello@capagraph.com)
CREATE TABLE IF NOT EXISTS contact_messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(160) NOT NULL,
    email VARCHAR(320) NOT NULL,
    company VARCHAR(200),
    topic VARCHAR(64) NOT NULL DEFAULT 'general',
    message TEXT NOT NULL CHECK (char_length(message) <= 10000),
    locale VARCHAR(8) NOT NULL DEFAULT 'en',
    delivery_status VARCHAR(32) NOT NULL DEFAULT 'pending',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    consent_at TIMESTAMPTZ,
    policy_version VARCHAR(32)
);

ALTER TABLE contact_messages
    ADD COLUMN IF NOT EXISTS consent_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS policy_version VARCHAR(32);

-- 11. Auditable Outbound Mail Delivery Log (Microsoft Graph OAuth2 sendMail)
CREATE TABLE IF NOT EXISTS email_delivery_log (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    template VARCHAR(64) NOT NULL,
    recipient VARCHAR(320) NOT NULL,
    sender VARCHAR(320) NOT NULL,
    subject VARCHAR(255) NOT NULL,
    provider VARCHAR(32) NOT NULL DEFAULT 'microsoft_graph',
    status VARCHAR(32) NOT NULL,
    error_message TEXT CHECK (error_message IS NULL OR char_length(error_message) <= 2000),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. Daily Ecosystem Time-Series Metrics (Feeds Offline TimesFM 2.5 Batch Forecaster)
CREATE TABLE IF NOT EXISTS daily_ecosystem_metrics (
    id BIGSERIAL PRIMARY KEY,
    metric_date DATE NOT NULL,
    metric_key VARCHAR(64) NOT NULL,
    category VARCHAR(64) NOT NULL DEFAULT 'all',
    value_numeric NUMERIC(14, 4) NOT NULL,
    metadata_json JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (metric_date, metric_key, category)
);

CREATE INDEX IF NOT EXISTS idx_daily_ecosystem_metrics_key_date
    ON daily_ecosystem_metrics (metric_key, category, metric_date DESC);


