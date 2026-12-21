-- B-56: certificates that can be verified from their QR code alone, withdrawn or replaced,
-- and templates with a minimum attendance for activities.
-- verification_code: SHA-256 of the certificate's fixed content (number, association, person,
-- date, title, text), written at issue; older certificates get it the first time their PDF is made.
ALTER TABLE issued_certificates ADD COLUMN verification_code VARCHAR(64);
-- The certificate issued in place of this one; the replaced one keeps status REPLACED.
ALTER TABLE issued_certificates ADD COLUMN replaced_by_id INTEGER REFERENCES issued_certificates(id) ON DELETE SET NULL;
CREATE UNIQUE INDEX ux_issued_certificates_verification ON issued_certificates(verification_code);
CREATE INDEX idx_issued_certificates_replaced_by ON issued_certificates(replaced_by_id);
-- Share of an activity's sessions (0-100) a person must attend; NULL means no requirement.
ALTER TABLE certificate_templates ADD COLUMN min_attendance_percent INTEGER;
