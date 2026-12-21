-- Suite channel on the local network (INT2, owner decision of 2026-12-20): TLS with a pinned certificate.
-- cert_fingerprint: SHA-256 of the other app's certificate, pinned at pairing (null for a pairing on this computer).
-- local_cert_fingerprint: this installation's certificate when the pairing was made, so "Regenerate" ends only
-- the pairings made with the certificate it replaces. cert_changed_at: the other app presented another certificate.
ALTER TABLE suite_peers ADD COLUMN cert_fingerprint VARCHAR(64);
ALTER TABLE suite_peers ADD COLUMN local_cert_fingerprint VARCHAR(64);
ALTER TABLE suite_peers ADD COLUMN cert_changed_at TIMESTAMP;
