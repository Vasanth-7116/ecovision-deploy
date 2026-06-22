-- ============================================================
-- V2: Sustainability metrics tables (partitioned by month)
-- EcoVision AI — Flyway Migration
-- ============================================================

-- ─── sustainability_metrics (range-partitioned by metric_date) ─
CREATE TABLE sustainability_metrics (
    id                      UUID         NOT NULL DEFAULT uuid_generate_v4(),
    campus_id               UUID         NOT NULL REFERENCES campuses(id) ON DELETE CASCADE,
    recorded_by             UUID         REFERENCES users(id) ON DELETE SET NULL,
    metric_date             DATE         NOT NULL,
    energy_kwh              DECIMAL(12,3) NOT NULL DEFAULT 0,
    water_liters            DECIMAL(14,3) NOT NULL DEFAULT 0,
    waste_kg                DECIMAL(10,3) NOT NULL DEFAULT 0,
    carbon_kg_co2e          DECIMAL(12,3) NOT NULL DEFAULT 0,
    renewable_energy_pct    DECIMAL(5,2)  NOT NULL DEFAULT 0
                            CHECK (renewable_energy_pct >= 0 AND renewable_energy_pct <= 100),
    sustainability_score    DECIMAL(5,2)
                            CHECK (sustainability_score IS NULL OR
                                   (sustainability_score >= 0 AND sustainability_score <= 100)),
    metadata                JSONB         NOT NULL DEFAULT '{}',
    created_at              TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    PRIMARY KEY (id, metric_date)
) PARTITION BY RANGE (metric_date);

COMMENT ON TABLE  sustainability_metrics                  IS 'Weekly sustainability metric snapshots per campus (partitioned by date)';
COMMENT ON COLUMN sustainability_metrics.energy_kwh       IS 'Total electricity consumption in kWh';
COMMENT ON COLUMN sustainability_metrics.water_liters     IS 'Total water consumption in litres';
COMMENT ON COLUMN sustainability_metrics.waste_kg         IS 'Total waste generated in kilograms';
COMMENT ON COLUMN sustainability_metrics.carbon_kg_co2e  IS 'Total CO2-equivalent emissions in kg';
COMMENT ON COLUMN sustainability_metrics.renewable_energy_pct IS 'Percentage of energy from renewable sources (0–100)';
COMMENT ON COLUMN sustainability_metrics.sustainability_score IS 'Composite sustainability score (0–100)';

-- ─── Partitions ───────────────────────────────────────────────
CREATE TABLE sustainability_metrics_2024 PARTITION OF sustainability_metrics
    FOR VALUES FROM ('2024-01-01') TO ('2025-01-01');

CREATE TABLE sustainability_metrics_2025 PARTITION OF sustainability_metrics
    FOR VALUES FROM ('2025-01-01') TO ('2026-01-01');

CREATE TABLE sustainability_metrics_2026 PARTITION OF sustainability_metrics
    FOR VALUES FROM ('2026-01-01') TO ('2027-01-01');

CREATE TABLE sustainability_metrics_2027 PARTITION OF sustainability_metrics
    FOR VALUES FROM ('2027-01-01') TO ('2028-01-01');

-- ─── Indexes ──────────────────────────────────────────────────
CREATE INDEX idx_metrics_campus_date  ON sustainability_metrics(campus_id, metric_date DESC);
CREATE INDEX idx_metrics_date         ON sustainability_metrics(metric_date DESC);
CREATE INDEX idx_metrics_recorded_by  ON sustainability_metrics(recorded_by);
CREATE INDEX idx_metrics_score        ON sustainability_metrics(sustainability_score DESC NULLS LAST);
CREATE INDEX idx_metrics_metadata     ON sustainability_metrics USING GIN(metadata);

-- ─── energy_alerts — threshold breach events ─────────────────
CREATE TABLE energy_alerts (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    campus_id       UUID         NOT NULL REFERENCES campuses(id) ON DELETE CASCADE,
    metric_id       UUID         NOT NULL,
    alert_type      VARCHAR(50)  NOT NULL,
    severity        VARCHAR(20)  NOT NULL DEFAULT 'MEDIUM'
                    CHECK (severity IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')),
    threshold_value DECIMAL(14,3),
    actual_value    DECIMAL(14,3),
    message         TEXT         NOT NULL,
    acknowledged    BOOLEAN      NOT NULL DEFAULT FALSE,
    acknowledged_by UUID         REFERENCES users(id) ON DELETE SET NULL,
    acknowledged_at TIMESTAMPTZ,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_energy_alerts_campus    ON energy_alerts(campus_id, created_at DESC);
CREATE INDEX idx_energy_alerts_severity  ON energy_alerts(severity, acknowledged);
CREATE INDEX idx_energy_alerts_unacked   ON energy_alerts(campus_id) WHERE acknowledged = FALSE;

COMMENT ON TABLE energy_alerts IS 'Threshold-breach events for energy, water, and waste metrics';
