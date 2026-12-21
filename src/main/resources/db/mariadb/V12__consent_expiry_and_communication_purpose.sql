-- B-55: the same change as SQLite V48 (consent end date, purpose of each communication).
-- Existing communications keep INSTITUTIONAL, the behaviour they were sent with.
ALTER TABLE member_consents ADD COLUMN expires_at datetime(6) NULL;
ALTER TABLE communications ADD COLUMN purpose varchar(20) NOT NULL DEFAULT 'INSTITUTIONAL';
CREATE INDEX idx_member_consents_person ON member_consents(association_id, user_id);
