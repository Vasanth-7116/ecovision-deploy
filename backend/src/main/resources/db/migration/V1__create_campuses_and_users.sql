-- ============================================================
-- V1: Create campuses and users tables
-- EcoVision AI — Flyway Migration
-- ============================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ─── ENUM Types ───────────────────────────────────────────────
CREATE TYPE user_role AS ENUM (
    'STUDENT',
    'FACULTY',
    'SUSTAINABILITY_OFFICER',
    'ADMIN'
);

CREATE TYPE processing_status AS ENUM (
    'PENDING',
    'PROCESSING',
    'COMPLETED',
    'FAILED'
);

CREATE TYPE message_role AS ENUM (
    'USER',
    'ASSISTANT'
);

CREATE TYPE notification_type AS ENUM (
    'ALERT',
    'REPORT_READY',
    'THRESHOLD_EXCEEDED',
    'SYSTEM'
);

-- ─── campuses ─────────────────────────────────────────────────
CREATE TABLE campuses (
    id                UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    name              VARCHAR(200) NOT NULL,
    code              VARCHAR(20)  NOT NULL UNIQUE,
    address           TEXT,
    city              VARCHAR(100),
    country           VARCHAR(100) NOT NULL DEFAULT 'India',
    total_area_sqm    DECIMAL(12,2),
    student_count     INTEGER,
    settings          JSONB        NOT NULL DEFAULT '{}',
    created_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_campuses_code ON campuses(code);
CREATE INDEX idx_campuses_city ON campuses(city);

COMMENT ON TABLE  campuses              IS 'University campuses managed by EcoVision AI';
COMMENT ON COLUMN campuses.code         IS 'Short unique identifier (e.g. MAIN, NORTH)';
COMMENT ON COLUMN campuses.settings     IS 'Campus-specific JSON configuration flags';

-- ─── users ────────────────────────────────────────────────────
CREATE TABLE users (
    id                              UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    email                           VARCHAR(255) NOT NULL UNIQUE,
    password_hash                   VARCHAR(255) NOT NULL,
    full_name                       VARCHAR(200) NOT NULL,
    role                            user_role    NOT NULL DEFAULT 'STUDENT',
    department                      VARCHAR(100),
    campus_id                       UUID         REFERENCES campuses(id) ON DELETE SET NULL,
    avatar_url                      TEXT,
    is_active                       BOOLEAN      NOT NULL DEFAULT TRUE,
    is_email_verified               BOOLEAN      NOT NULL DEFAULT FALSE,
    email_verification_token        VARCHAR(255),
    email_verification_expires_at   TIMESTAMPTZ,
    failed_login_attempts           INTEGER      NOT NULL DEFAULT 0,
    locked_until                    TIMESTAMPTZ,
    last_login_at                   TIMESTAMPTZ,
    password_changed_at             TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    created_at                      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
    updated_at                      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_users_email     ON users(email);
CREATE INDEX idx_users_campus_id ON users(campus_id);
CREATE INDEX idx_users_role      ON users(role);
CREATE INDEX idx_users_active    ON users(is_active) WHERE is_active = TRUE;

COMMENT ON TABLE  users                    IS 'Platform users — students, faculty, sustainability officers, admins';
COMMENT ON COLUMN users.password_hash      IS 'BCrypt hashed password — never store plaintext';
COMMENT ON COLUMN users.failed_login_attempts IS 'Counter reset on successful login, incremented on failure';
COMMENT ON COLUMN users.locked_until       IS 'Account locked if not null and > NOW()';

-- ─── password_history ─────────────────────────────────────────
CREATE TABLE password_history (
    id            UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id       UUID         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    password_hash VARCHAR(255) NOT NULL,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_password_history_user_id ON password_history(user_id, created_at DESC);

COMMENT ON TABLE password_history IS 'Last N password hashes per user to prevent reuse';

-- ─── refresh_tokens ───────────────────────────────────────────
CREATE TABLE refresh_tokens (
    id          UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id     UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash  VARCHAR(255) NOT NULL UNIQUE,
    device_info TEXT,
    ip_address  INET,
    expires_at  TIMESTAMPTZ NOT NULL,
    revoked_at  TIMESTAMPTZ,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_refresh_tokens_user_id    ON refresh_tokens(user_id);
CREATE INDEX idx_refresh_tokens_token_hash ON refresh_tokens(token_hash);
CREATE INDEX idx_refresh_tokens_expires_at ON refresh_tokens(expires_at);

COMMENT ON TABLE  refresh_tokens            IS 'JWT refresh tokens — stored as SHA-256 hashes';
COMMENT ON COLUMN refresh_tokens.token_hash IS 'SHA-256(rawRefreshToken) — never store raw token';
COMMENT ON COLUMN refresh_tokens.revoked_at IS 'Set when token is manually revoked (logout)';

-- ─── password_reset_tokens ────────────────────────────────────
CREATE TABLE password_reset_tokens (
    id          UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id     UUID         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash  VARCHAR(255) NOT NULL UNIQUE,
    expires_at  TIMESTAMPTZ  NOT NULL,
    used_at     TIMESTAMPTZ,
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_password_reset_tokens_token_hash ON password_reset_tokens(token_hash);
CREATE INDEX idx_password_reset_tokens_user_id    ON password_reset_tokens(user_id);

COMMENT ON TABLE  password_reset_tokens         IS 'Single-use password reset tokens (15-minute TTL)';
COMMENT ON COLUMN password_reset_tokens.used_at IS 'Non-null indicates token has been consumed';

-- ─── updated_at auto-update trigger function ──────────────────
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_campuses_updated_at
    BEFORE UPDATE ON campuses
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ─── Seed: Default campus ─────────────────────────────────────
INSERT INTO campuses (name, code, address, city, country, total_area_sqm, student_count)
VALUES (
    'Main Campus',
    'MAIN',
    '123 University Avenue',
    'Bangalore',
    'India',
    500000.00,
    5000
);

-- ─── Seed: System Admin user ──────────────────────────────────
-- Default password: Admin@123456 — MUST be changed in production
-- Hash generated with BCrypt strength 12
INSERT INTO users (
    email,
    password_hash,
    full_name,
    role,
    is_active,
    is_email_verified,
    campus_id
) VALUES (
    'admin@ecovision.ai',
    '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/MrB0pHRFi',
    'System Administrator',
    'ADMIN',
    TRUE,
    TRUE,
    (SELECT id FROM campuses WHERE code = 'MAIN')
);
