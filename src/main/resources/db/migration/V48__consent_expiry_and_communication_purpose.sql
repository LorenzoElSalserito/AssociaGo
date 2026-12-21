-- B-55 (TRD-COM-005, MEM-005, DAT-032): consents may expire, and every communication states its purpose.
--   * member_consents.expires_at: optional end of a consent (NULL = no end); an expired consent counts as not given.
--   * communications.purpose: INSTITUTIONAL (notices to members: convocations, dues, the life of the association;
--     no consent needed) or INFORMATIONAL (newsletters and promotion: only people with a valid consent).
--     Existing communications were sent to every member, so they keep INSTITUTIONAL.
-- Columns are only added: no row is read, changed or lost.
ALTER TABLE member_consents ADD COLUMN expires_at TIMESTAMP;
ALTER TABLE communications ADD COLUMN purpose VARCHAR(20) NOT NULL DEFAULT 'INSTITUTIONAL';
CREATE INDEX idx_member_consents_person ON member_consents(association_id, user_id);
