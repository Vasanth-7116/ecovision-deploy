-- ============================================================
-- V6: Reports and notifications
-- EcoVision AI — Flyway Migration
-- ============================================================

-- ─── reports ──────────────────────────────────────────────────
CREATE TABLE reports (
    id                  UUID             PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id             UUID             NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    campus_id           UUID             REFERENCES campuses(id) ON DELETE SET NULL,
    report_type         VARCHAR(50)      NOT NULL
                        CHECK (report_type IN (
                            'CARBON_FOOTPRINT',
                            'WASTE_ANALYSIS',
                            'SUSTAINABILITY_SUMMARY',
                            'ENERGY_AUDIT',
                            'WATER_USAGE',
                            'CAMPUS_COMPARISON',
                            'CUSTOM'
                        )),
    title               VARCHAR(500)     NOT NULL,
    description         TEXT,
    date_from           DATE,
    date_to             DATE,
    generation_status   processing_status NOT NULL DEFAULT 'PENDING',
    ai_narrative        TEXT,
    storage_url         TEXT,
    file_size           BIGINT           CHECK (file_size IS NULL OR file_size > 0),
    metadata            JSONB            NOT NULL DEFAULT '{}',
    created_at          TIMESTAMPTZ      NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ      NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_report_dates CHECK (
        date_from IS NULL OR date_to IS NULL OR date_from <= date_to
    )
);

CREATE INDEX idx_reports_user_id     ON reports(user_id, created_at DESC);
CREATE INDEX idx_reports_campus_id   ON reports(campus_id, created_at DESC);
CREATE INDEX idx_reports_status      ON reports(generation_status);
CREATE INDEX idx_reports_type        ON reports(report_type);
CREATE INDEX idx_reports_created_at  ON reports(created_at DESC);

COMMENT ON TABLE  reports                   IS 'Generated sustainability reports (PDF/JSON)';
COMMENT ON COLUMN reports.report_type       IS 'Category of the generated report';
COMMENT ON COLUMN reports.ai_narrative      IS 'Granite-generated executive summary narrative';
COMMENT ON COLUMN reports.storage_url       IS 'S3/R2 key for the generated PDF file';
COMMENT ON COLUMN reports.generation_status IS 'PENDING → PROCESSING → COMPLETED | FAILED';

-- ─── notifications ────────────────────────────────────────────
CREATE TABLE notifications (
    id          UUID              PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id     UUID              NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type        notification_type NOT NULL DEFAULT 'SYSTEM',
    title       VARCHAR(500)      NOT NULL,
    message     TEXT              NOT NULL,
    is_read     BOOLEAN           NOT NULL DEFAULT FALSE,
    action_url  TEXT,
    metadata    JSONB             NOT NULL DEFAULT '{}',
    created_at  TIMESTAMPTZ       NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_notifications_user_id    ON notifications(user_id, is_read, created_at DESC);
CREATE INDEX idx_notifications_unread     ON notifications(user_id) WHERE is_read = FALSE;
CREATE INDEX idx_notifications_type       ON notifications(type);
CREATE INDEX idx_notifications_created_at ON notifications(created_at DESC);

COMMENT ON TABLE  notifications            IS 'In-app notifications delivered to users';
COMMENT ON COLUMN notifications.action_url IS 'Optional deep-link URL for the notification CTA';
COMMENT ON COLUMN notifications.metadata   IS 'Type-specific extra data (thresholds, report IDs, etc.)';

-- ─── Updated_at trigger for reports ───────────────────────────
CREATE TRIGGER trg_reports_updated_at
    BEFORE UPDATE ON reports
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ─── Function: send_notification helper ───────────────────────
-- Allows other PL/pgSQL procedures to insert notifications
CREATE OR REPLACE FUNCTION send_notification(
    p_user_id   UUID,
    p_type      notification_type,
    p_title     TEXT,
    p_message   TEXT,
    p_action_url TEXT DEFAULT NULL,
    p_metadata  JSONB DEFAULT '{}'::JSONB
) RETURNS UUID AS $$
DECLARE
    v_id UUID;
BEGIN
    INSERT INTO notifications (user_id, type, title, message, action_url, metadata)
    VALUES (p_user_id, p_type, p_title, p_message, p_action_url, p_metadata)
    RETURNING id INTO v_id;
    RETURN v_id;
END;
$$ LANGUAGE plpgsql;
