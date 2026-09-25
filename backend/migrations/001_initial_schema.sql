-- CyberRisk Intelligence — initial schema migration
-- Run: python scripts/run_migration.py

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ---------------------------------------------------------------------------
-- Assets
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS assets (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name            VARCHAR(255) NOT NULL,
    criticality_score NUMERIC(5, 2) NOT NULL
        CHECK (criticality_score >= 0 AND criticality_score <= 100),
    business_unit   VARCHAR(128) NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_assets_business_unit ON assets (business_unit);

-- ---------------------------------------------------------------------------
-- Asset dependency graph (parent depends on child)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS asset_dependencies (
    id              SERIAL PRIMARY KEY,
    parent_asset_id UUID NOT NULL REFERENCES assets (id) ON DELETE CASCADE,
    child_asset_id  UUID NOT NULL REFERENCES assets (id) ON DELETE CASCADE,
    CONSTRAINT asset_dependencies_unique UNIQUE (parent_asset_id, child_asset_id),
    CONSTRAINT asset_dependencies_no_self CHECK (parent_asset_id <> child_asset_id)
);

CREATE INDEX IF NOT EXISTS idx_asset_dependencies_parent ON asset_dependencies (parent_asset_id);
CREATE INDEX IF NOT EXISTS idx_asset_dependencies_child ON asset_dependencies (child_asset_id);

-- ---------------------------------------------------------------------------
-- Normalized findings (ingested security telemetry)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS findings (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    asset_id        UUID NOT NULL REFERENCES assets (id) ON DELETE CASCADE,
    finding_type    VARCHAR(128) NOT NULL,
    severity        VARCHAR(32) NOT NULL,
    cvss_score      NUMERIC(3, 1) NOT NULL
        CHECK (cvss_score >= 0 AND cvss_score <= 10),
    source_tool     VARCHAR(128) NOT NULL,
    timestamp       TIMESTAMPTZ NOT NULL,
    exploit_status  VARCHAR(64) NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_findings_asset_id ON findings (asset_id);
CREATE INDEX IF NOT EXISTS idx_findings_severity ON findings (severity);
CREATE INDEX IF NOT EXISTS idx_findings_timestamp ON findings (timestamp DESC);

-- ---------------------------------------------------------------------------
-- GRC controls
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS controls (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name                VARCHAR(128) NOT NULL UNIQUE,
    effectiveness_score NUMERIC(5, 2) NOT NULL
        CHECK (effectiveness_score >= 0 AND effectiveness_score <= 100),
    framework_mapping   JSONB NOT NULL DEFAULT '{}'::JSONB,
    ccm_status          VARCHAR(64) NOT NULL,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------------------
-- Control evidence feed (triggers Bayesian recalculation)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS control_evidence (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    control_id          UUID NOT NULL REFERENCES controls (id) ON DELETE CASCADE,
    timestamp           TIMESTAMPTZ NOT NULL,
    effectiveness_score NUMERIC(5, 2) NOT NULL,
    source              VARCHAR(256) NOT NULL,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_control_evidence_control_id ON control_evidence (control_id);
CREATE INDEX IF NOT EXISTS idx_control_evidence_timestamp ON control_evidence (timestamp DESC);

-- ---------------------------------------------------------------------------
-- Risk acceptance / exception workflow
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS risk_acceptances (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    description     TEXT NOT NULL,
    owner           VARCHAR(128) NOT NULL,
    approval_chain  JSONB NOT NULL DEFAULT '[]'::JSONB,
    expiry_date     DATE NOT NULL,
    status          VARCHAR(32) NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_risk_acceptances_status ON risk_acceptances (status);

-- ---------------------------------------------------------------------------
-- Security investments (optimizer input)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS investments (
    id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name                    VARCHAR(256) NOT NULL,
    cost                    NUMERIC(14, 2) NOT NULL CHECK (cost >= 0),
    projected_ale_reduction NUMERIC(14, 2) NOT NULL CHECK (projected_ale_reduction >= 0),
    rosi                    NUMERIC(8, 4) NOT NULL,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
