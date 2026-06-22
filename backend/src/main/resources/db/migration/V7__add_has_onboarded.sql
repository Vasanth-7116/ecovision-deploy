-- V6: Add has_onboarded to users

ALTER TABLE users ADD COLUMN has_onboarded BOOLEAN NOT NULL DEFAULT FALSE;
