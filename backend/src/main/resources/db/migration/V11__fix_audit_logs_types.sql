-- V11: Alter audit_logs to fix Hibernate schema validation

ALTER TABLE audit_logs ALTER COLUMN ip_address TYPE VARCHAR(45) USING ip_address::VARCHAR;
