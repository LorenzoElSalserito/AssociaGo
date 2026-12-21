-- B-56: the same change as SQLite V49 (verification code, replacement link, minimum attendance).
ALTER TABLE issued_certificates ADD COLUMN verification_code varchar(64) NULL;
ALTER TABLE issued_certificates ADD COLUMN replaced_by_id bigint NULL;
ALTER TABLE issued_certificates ADD CONSTRAINT fk_issued_certificates_replaced_by
    FOREIGN KEY (replaced_by_id) REFERENCES issued_certificates(id) ON DELETE SET NULL;
CREATE UNIQUE INDEX ux_issued_certificates_verification ON issued_certificates(verification_code);
CREATE INDEX idx_issued_certificates_replaced_by ON issued_certificates(replaced_by_id);
ALTER TABLE certificate_templates ADD COLUMN min_attendance_percent int NULL;
