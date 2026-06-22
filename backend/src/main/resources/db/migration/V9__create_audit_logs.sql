-- ============================================================
-- V7: Audit logging (partitioned by created_at)
-- EcoVision AI — Flyway Migration
-- ============================================================

-- ─── audit_logs (range-partitioned by timestamp) ──────────────
CREATE TABLE audit_logs (
    id              UUID         NOT NULL DEFAULT uuid_generate_v4(),
    user_id         UUID         REFERENCES users(id) ON DELETE SET NULL,
    action          VARCHAR(100) NOT NULL,
    resource_type   VARCHAR(100),
    resource_id     VARCHAR(255),
    ip_address      INET,
    user_agent      TEXT,
    request_body    JSONB,
    response_status INTEGER      CHECK (response_status IS NULL OR
                                        (response_status >= 100 AND response_status <= 599)),
    duration_ms     INTEGER      CHECK (duration_ms IS NULL OR duration_ms >= 0),
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    PRIMARY KEY (id, created_at)
) PARTITION BY RANGE (created_at);

COMMENT ON TABLE  audit_logs              IS 'Immutable audit trail of all significant API actions (partitioned by month)';
COMMENT ON COLUMN audit_logs.action       IS 'Verb-noun action key, e.g. USER_LOGIN, REPORT_GENERATED';
COMMENT ON COLUMN audit_logs.resource_type IS 'Entity type affected, e.g. User, CarbonReport, Document';
COMMENT ON COLUMN audit_logs.resource_id  IS 'UUID or other identifier of the affected resource';
COMMENT ON COLUMN audit_logs.request_body IS 'Sanitized request payload (PII/passwords must be redacted)';

-- ─── Partitions (by year) ─────────────────────────────────────
CREATE TABLE audit_logs_2024 PARTITION OF audit_logs
    FOR VALUES FROM ('2024-01-01 00:00:00+00') TO ('2025-01-01 00:00:00+00');

CREATE TABLE audit_logs_2025 PARTITION OF audit_logs
    FOR VALUES FROM ('2025-01-01 00:00:00+00') TO ('2026-01-01 00:00:00+00');

CREATE TABLE audit_logs_2026 PARTITION OF audit_logs
    FOR VALUES FROM ('2026-01-01 00:00:00+00') TO ('2027-01-01 00:00:00+00');

CREATE TABLE audit_logs_2027 PARTITION OF audit_logs
    FOR VALUES FROM ('2027-01-01 00:00:00+00') TO ('2028-01-01 00:00:00+00');

CREATE TABLE audit_logs_2028 PARTITION OF audit_logs
    FOR VALUES FROM ('2028-01-01 00:00:00+00') TO ('2029-01-01 00:00:00+00');

-- ─── Indexes ──────────────────────────────────────────────────
CREATE INDEX idx_audit_logs_user_id    ON audit_logs(user_id, created_at DESC);
CREATE INDEX idx_audit_logs_action     ON audit_logs(action, created_at DESC);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at DESC);
CREATE INDEX idx_audit_logs_resource   ON audit_logs(resource_type, resource_id);
CREATE INDEX idx_audit_logs_status     ON audit_logs(response_status) WHERE response_status >= 400;

-- ─── Auto-create future partitions ────────────────────────────
CREATE OR REPLACE FUNCTION create_audit_partition_if_needed()
RETURNS void AS $$
DECLARE
    v_next_year     INTEGER;
    v_partition_name TEXT;
    v_start_date    TEXT;
    v_end_date      TEXT;
BEGIN
    v_next_year      := EXTRACT(YEAR FROM NOW())::INTEGER + 1;
    v_partition_name := 'audit_logs_' || v_next_year;
    v_start_date     := v_next_year       || '-01-01 00:00:00+00';
    v_end_date       := (v_next_year + 1) || '-01-01 00:00:00+00';

    IF NOT EXISTS (
        SELECT 1
        FROM   pg_tables
        WHERE  schemaname = 'public'
        AND    tablename  = v_partition_name
    ) THEN
        EXECUTE format(
            'CREATE TABLE %I PARTITION OF audit_logs '
            'FOR VALUES FROM (%L::timestamptz) TO (%L::timestamptz)',
            v_partition_name,
            v_start_date,
            v_end_date
        );
        RAISE NOTICE 'Created audit partition: %', v_partition_name;
    END IF;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION create_audit_partition_if_needed() IS
    'Call annually (or via pg_cron) to create next-year audit_logs partition before it is needed';

-- ─── Audit log cleanup function (GDPR right-to-erasure) ───────
CREATE OR REPLACE FUNCTION anonymize_audit_logs_for_user(p_user_id UUID)
RETURNS INTEGER AS $$
DECLARE
    v_updated INTEGER;
BEGIN
    UPDATE audit_logs
    SET    user_id      = NULL,
           ip_address   = NULL,
           user_agent   = NULL,
           request_body = NULL
    WHERE  user_id = p_user_id;
    GET DIAGNOSTICS v_updated = ROW_COUNT;
    RETURN v_updated;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION anonymize_audit_logs_for_user(UUID) IS
    'Anonymize personal data in audit_logs for GDPR erasure requests — preserves the audit record structure';
