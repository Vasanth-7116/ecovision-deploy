-- ============================================================
-- V5: AI Chat sessions and messages
-- EcoVision AI — Flyway Migration
-- ============================================================

-- ─── chat_sessions ────────────────────────────────────────────
CREATE TABLE chat_sessions (
    id              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id         UUID         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    campus_id       UUID         REFERENCES campuses(id) ON DELETE SET NULL,
    title           VARCHAR(500) NOT NULL DEFAULT 'New Conversation',
    is_active       BOOLEAN      NOT NULL DEFAULT TRUE,
    total_messages  INTEGER      NOT NULL DEFAULT 0 CHECK (total_messages >= 0),
    total_tokens    INTEGER      NOT NULL DEFAULT 0  CHECK (total_tokens >= 0),
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_chat_sessions_user_id ON chat_sessions(user_id, updated_at DESC);
CREATE INDEX idx_chat_sessions_active  ON chat_sessions(user_id) WHERE is_active = TRUE;

COMMENT ON TABLE  chat_sessions               IS 'AI chat conversation sessions per user';
COMMENT ON COLUMN chat_sessions.title         IS 'Auto-generated from first user message (first 100 chars)';
COMMENT ON COLUMN chat_sessions.total_tokens  IS 'Running total of tokens consumed — used for quota tracking';

-- ─── chat_messages ────────────────────────────────────────────
CREATE TABLE chat_messages (
    id                  UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id          UUID         NOT NULL REFERENCES chat_sessions(id) ON DELETE CASCADE,
    role                message_role NOT NULL,
    content             TEXT         NOT NULL CHECK (length(content) > 0),
    source_documents    JSONB        NOT NULL DEFAULT '[]',
    token_count         INTEGER      CHECK (token_count IS NULL OR token_count >= 0),
    latency_ms          INTEGER      CHECK (latency_ms IS NULL OR latency_ms >= 0),
    model_used          VARCHAR(100),
    temperature         DECIMAL(3,2) CHECK (temperature IS NULL OR (temperature >= 0 AND temperature <= 2)),
    is_error            BOOLEAN      NOT NULL DEFAULT FALSE,
    error_message       TEXT,
    created_at          TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_chat_messages_session_id ON chat_messages(session_id, created_at ASC);
CREATE INDEX idx_chat_messages_role       ON chat_messages(session_id, role);
CREATE INDEX idx_chat_messages_error      ON chat_messages(session_id) WHERE is_error = TRUE;

COMMENT ON TABLE  chat_messages                  IS 'Individual messages within a chat session';
COMMENT ON COLUMN chat_messages.source_documents IS 'Array of RAG source chunks used in the AI response';
COMMENT ON COLUMN chat_messages.latency_ms       IS 'Time taken for AI model to respond in milliseconds';
COMMENT ON COLUMN chat_messages.is_error         IS 'True if the AI service returned an error for this message';

-- ─── Trigger: update session metadata on new message ──────────
CREATE OR REPLACE FUNCTION update_chat_session_on_message()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE chat_sessions
    SET
        updated_at     = NOW(),
        total_messages = total_messages + 1,
        total_tokens   = total_tokens + COALESCE(NEW.token_count, 0),
        -- Auto-title from first user message
        title = CASE
            WHEN total_messages = 0 AND NEW.role = 'USER'
            THEN LEFT(TRIM(NEW.content), 100)
            ELSE title
        END
    WHERE id = NEW.session_id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_update_chat_session
    AFTER INSERT ON chat_messages
    FOR EACH ROW EXECUTE FUNCTION update_chat_session_on_message();

-- ─── Updated_at trigger for chat_sessions ─────────────────────
CREATE TRIGGER trg_chat_sessions_updated_at
    BEFORE UPDATE ON chat_sessions
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();
