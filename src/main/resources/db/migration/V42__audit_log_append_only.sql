-- Audit log is append-only (ADR-006, PRD P10; BACKEND_SCHEMA S-02, backlog B-09).
-- Before: association_id REFERENCES associations ON DELETE CASCADE, so
-- deleting an association deleted its whole history.
-- After:  association_id is a plain historical value (no foreign key) and
-- association_label keeps the name the association had; user_id keeps
-- ON DELETE SET NULL (people are anonymised, the entry stays).
-- Triggers refuse DELETE and any UPDATE except the SET NULL of user_id done
-- by the foreign key. A future retention job (BACKEND_SCHEMA §9.4) will
-- need its own migration to purge entries.
--
-- audit_log has no child tables, so it can be rebuilt directly.

CREATE TABLE audit_log_next (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    association_id INTEGER,
    association_label TEXT,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(50) NOT NULL,
    entity_type VARCHAR(100) NOT NULL,
    entity_id INTEGER,
    description TEXT,
    old_value TEXT,
    new_value TEXT,
    ip_address VARCHAR(45),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE audit_log_v42_seq AS SELECT name, seq FROM sqlite_sequence WHERE name = 'audit_log';

INSERT INTO audit_log_next (id, association_id, association_label, user_id, action, entity_type, entity_id,
                            description, old_value, new_value, ip_address, created_at)
SELECT l.id, l.association_id, a.name, l.user_id, l.action, l.entity_type, l.entity_id,
       l.description, l.old_value, l.new_value, l.ip_address, l.created_at
FROM audit_log l LEFT JOIN associations a ON a.id = l.association_id;

DROP TABLE audit_log;
ALTER TABLE audit_log_next RENAME TO audit_log;

INSERT INTO sqlite_sequence (name, seq)
    SELECT s.name, s.seq FROM audit_log_v42_seq s
    WHERE NOT EXISTS (SELECT 1 FROM sqlite_sequence q WHERE q.name = s.name);
UPDATE sqlite_sequence
    SET seq = MAX(seq, (SELECT s.seq FROM audit_log_v42_seq s WHERE s.name = sqlite_sequence.name))
    WHERE name IN (SELECT name FROM audit_log_v42_seq);
DROP TABLE audit_log_v42_seq;

CREATE INDEX idx_audit_log_assoc_created ON audit_log(association_id, created_at);
CREATE INDEX idx_audit_log_assoc_entity ON audit_log(association_id, entity_type);
CREATE INDEX idx_audit_log_entity ON audit_log(entity_type, entity_id);
CREATE INDEX idx_audit_log_user ON audit_log(user_id);

CREATE TRIGGER audit_log_no_delete BEFORE DELETE ON audit_log
BEGIN
    SELECT RAISE(ABORT, 'audit_log is append-only');
END;

CREATE TRIGGER audit_log_no_update
BEFORE UPDATE OF id, association_id, association_label, action, entity_type, entity_id,
                 description, old_value, new_value, ip_address, created_at ON audit_log
BEGIN
    SELECT RAISE(ABORT, 'audit_log is append-only');
END;

CREATE TRIGGER audit_log_user_only_cleared BEFORE UPDATE OF user_id ON audit_log
WHEN NEW.user_id IS NOT NULL
BEGIN
    SELECT RAISE(ABORT, 'audit_log is append-only');
END;
