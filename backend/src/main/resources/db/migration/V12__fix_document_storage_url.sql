-- V12: Make documents.storage_url nullable and add missing entity columns
-- storage_url is set after async processing, so cannot be NOT NULL at insert time

ALTER TABLE documents
    ALTER COLUMN storage_url DROP NOT NULL;
