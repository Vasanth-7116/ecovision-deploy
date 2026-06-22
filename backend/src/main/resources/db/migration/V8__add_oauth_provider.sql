-- V7: Add OAuth provider support to users table

ALTER TABLE users
  ADD COLUMN auth_provider VARCHAR(20) NOT NULL DEFAULT 'LOCAL',
  ADD COLUMN provider_id VARCHAR(255),
  ALTER COLUMN password_hash DROP NOT NULL;

CREATE INDEX idx_users_provider_id ON users(provider_id);

CREATE TABLE oauth2_callback_tokens (
    code VARCHAR(100) PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at TIMESTAMPTZ NOT NULL
);
