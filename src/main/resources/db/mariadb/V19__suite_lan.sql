-- Suite channel on the local network (INT2): same columns as SQLite V55.
ALTER TABLE suite_peers ADD COLUMN cert_fingerprint varchar(64) NULL;
ALTER TABLE suite_peers ADD COLUMN local_cert_fingerprint varchar(64) NULL;
ALTER TABLE suite_peers ADD COLUMN cert_changed_at datetime(6) NULL;
