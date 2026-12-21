-- ADR-015 / B-14 / BACKEND_SCHEMA S-01, S-17, S-20: one person registry
-- (users), memberships (user_associations) and the legal members register.
--
-- Backward compatible: nothing is dropped. Legacy member_id columns and the
-- members table stay as they are (an older AssociaGo still reads and writes
-- them); the new code only uses user_id. Cases the migration cannot decide on
-- its own go to data_review_items, for the user to confirm or fix one by one.

-- 1. Review queue for data the user must check by hand.
CREATE TABLE data_review_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    association_id INTEGER,
    kind TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id INTEGER,
    related_id INTEGER,
    details TEXT,
    status TEXT NOT NULL DEFAULT 'OPEN',
    resolution TEXT,
    source TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    resolved_at DATETIME
);
CREATE INDEX idx_data_review_items_association ON data_review_items(association_id, status);

-- Merges of duplicate persons, with what each one replaced (ADR-015 §2).
CREATE TABLE person_merges (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    association_id INTEGER,
    survivor_user_id INTEGER NOT NULL,
    merged_user_id INTEGER NOT NULL,
    snapshot TEXT,
    merged_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_person_merges_survivor ON person_merges(survivor_user_id);
CREATE INDEX idx_person_merges_association ON person_merges(association_id);

-- 2. Legacy members -> persons.
ALTER TABLE users ADD COLUMN legacy_member_id INTEGER;
CREATE TABLE member_user_map (
    member_id INTEGER PRIMARY KEY,
    user_id INTEGER NOT NULL,
    match_rule TEXT NOT NULL,
    mapped_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 2a. Same tax code.
INSERT INTO member_user_map (member_id, user_id, match_rule)
SELECT m.id, u.id, 'TAX_CODE'
FROM members m JOIN users u ON upper(trim(u.tax_code)) = upper(trim(m.fiscal_code))
WHERE trim(coalesce(m.fiscal_code, '')) <> '';

-- 2b. No other automatic link (owner decision, ADR-015 §2): a shared email or
--     name is not proof of identity. Those members become persons of their
--     own and the possible duplicates go to the guided review below.

-- 2c. Everyone else becomes a person. Members sharing a tax code become one person.
INSERT INTO users (first_name, last_name, tax_code, email, phone, birth_date, address, legacy_member_id)
SELECT m.first_name, m.last_name, nullif(upper(trim(m.fiscal_code)), ''), m.email, m.phone, m.birth_date, m.address, m.id
FROM members m
WHERE m.id NOT IN (SELECT member_id FROM member_user_map)
  AND (trim(coalesce(m.fiscal_code, '')) = ''
       OR m.id = (SELECT min(m2.id) FROM members m2
                  WHERE upper(trim(m2.fiscal_code)) = upper(trim(m.fiscal_code))
                    AND m2.id NOT IN (SELECT member_id FROM member_user_map)))
ORDER BY m.id;
INSERT INTO member_user_map (member_id, user_id, match_rule)
SELECT m.id, u.id, 'CREATED' FROM members m JOIN users u ON u.legacy_member_id = m.id
WHERE m.id NOT IN (SELECT member_id FROM member_user_map);
INSERT INTO member_user_map (member_id, user_id, match_rule)
SELECT m.id, u.id, 'CREATED'
FROM members m JOIN users u ON u.legacy_member_id IS NOT NULL
     AND upper(trim(u.tax_code)) = upper(trim(m.fiscal_code))
WHERE m.id NOT IN (SELECT member_id FROM member_user_map) AND trim(coalesce(m.fiscal_code, '')) <> '';

-- 2d. To complete by hand: persons created from members, with their legacy data.
--     Same email as another person: possibly the same person, the user decides.
INSERT INTO data_review_items (kind, entity_type, entity_id, related_id, details, source)
SELECT 'POSSIBLE_DUPLICATE_PERSON', 'User', o.id, c.id, 'EMAIL ' || lower(trim(c.email)), 'V46'
FROM users c JOIN users o ON o.id <> c.id AND lower(trim(o.email)) = lower(trim(c.email))
WHERE c.legacy_member_id IS NOT NULL AND trim(coalesce(c.email, '')) <> ''
  AND (o.legacy_member_id IS NULL OR o.id < c.id);
INSERT INTO data_review_items (kind, entity_type, entity_id, related_id, details, source)
SELECT 'PERSON_WITHOUT_MEMBERSHIP', 'User', u.id, u.legacy_member_id, u.last_name || ' ' || u.first_name, 'V46'
FROM users u WHERE u.legacy_member_id IS NOT NULL;

-- 3. Tables whose legacy member_id was NOT NULL or pointed to members are rebuilt.
--    volunteer_shifts references volunteers: parked first, as in V41/V45.
CREATE TABLE v46_seq AS SELECT name, seq FROM sqlite_sequence
    WHERE name IN ('volunteers', 'volunteer_shifts', 'medical_certificates', 'member_consents');
CREATE TABLE volunteer_shifts_v46_copy AS SELECT * FROM volunteer_shifts;
DROP TABLE volunteer_shifts;
CREATE TABLE volunteers_next (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    member_id INTEGER,
    skills TEXT,
    availability TEXT,
    status TEXT DEFAULT 'ACTIVE',
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    association_id INTEGER REFERENCES associations(id) ON DELETE CASCADE
);
INSERT INTO volunteers_next (id, member_id, skills, availability, status, notes, created_at, updated_at)
SELECT id, member_id, skills, availability, status, notes, created_at, updated_at FROM volunteers;
DROP TABLE volunteers;
ALTER TABLE volunteers_next RENAME TO volunteers;
CREATE INDEX idx_volunteers_member ON volunteers(member_id);
CREATE TABLE volunteer_shifts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    volunteer_id INTEGER NOT NULL,
    event_id INTEGER,
    activity_id INTEGER,
    start_time DATETIME NOT NULL,
    end_time DATETIME NOT NULL,
    role TEXT,
    hours_worked DECIMAL(5, 2),
    status TEXT DEFAULT 'SCHEDULED', description TEXT, hourly_value DECIMAL(10, 2), verified_by INTEGER REFERENCES users(id) ON DELETE SET NULL, verified_at DATETIME,
    FOREIGN KEY (volunteer_id) REFERENCES volunteers(id) ON DELETE CASCADE,
    FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE SET NULL,
    FOREIGN KEY (activity_id) REFERENCES activities(id) ON DELETE SET NULL
);
INSERT INTO volunteer_shifts (id, volunteer_id, event_id, activity_id, start_time, end_time, role, hours_worked, status, description, hourly_value, verified_by, verified_at)
SELECT id, volunteer_id, event_id, activity_id, start_time, end_time, role, hours_worked, status, description, hourly_value, verified_by, verified_at FROM volunteer_shifts_v46_copy;
DROP TABLE volunteer_shifts_v46_copy;
CREATE INDEX idx_volunteer_shifts_activity ON volunteer_shifts(activity_id);
CREATE INDEX idx_volunteer_shifts_event ON volunteer_shifts(event_id);
CREATE INDEX idx_volunteer_shifts_volunteer ON volunteer_shifts(volunteer_id);
CREATE INDEX idx_volunteer_shifts_verified_by ON volunteer_shifts(verified_by);
CREATE TABLE medical_certificates_next (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    member_id       INTEGER,
    association_id  INTEGER NOT NULL,
    certificate_type VARCHAR(50) NOT NULL DEFAULT 'NON_AGONISTIC',
    issue_date      DATE,
    expiry_date     DATE,
    issued_by       VARCHAR(255),
    medical_facility VARCHAR(255),
    file_path       VARCHAR(500),
    status          VARCHAR(30) NOT NULL DEFAULT 'MISSING',
    notes           TEXT,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (association_id) REFERENCES associations(id) ON DELETE CASCADE
);
INSERT INTO medical_certificates_next (id, member_id, association_id, certificate_type, issue_date, expiry_date, issued_by, medical_facility, file_path, status, notes, created_at, updated_at)
SELECT id, member_id, association_id, certificate_type, issue_date, expiry_date, issued_by, medical_facility, file_path, status, notes, created_at, updated_at FROM medical_certificates;
DROP TABLE medical_certificates;
ALTER TABLE medical_certificates_next RENAME TO medical_certificates;
CREATE INDEX idx_medical_cert_member ON medical_certificates(member_id);
CREATE INDEX idx_medical_cert_assoc ON medical_certificates(association_id);
CREATE INDEX idx_medical_cert_expiry ON medical_certificates(expiry_date);
CREATE INDEX idx_medical_cert_status ON medical_certificates(association_id, status);
CREATE TABLE member_consents_next (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    member_id INTEGER,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    association_id INTEGER NOT NULL REFERENCES associations(id),
    consent_type VARCHAR(50) NOT NULL,
    lawful_basis VARCHAR(50),
    granted BOOLEAN DEFAULT FALSE,
    granted_at TIMESTAMP,
    revoked_at TIMESTAMP,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO member_consents_next (id, member_id, association_id, consent_type, lawful_basis, granted, granted_at, revoked_at, notes, created_at, updated_at)
SELECT id, member_id, association_id, consent_type, lawful_basis, granted, granted_at, revoked_at, notes, created_at, updated_at FROM member_consents;
DROP TABLE member_consents;
ALTER TABLE member_consents_next RENAME TO member_consents;
CREATE INDEX idx_member_consents_association ON member_consents(association_id);
CREATE INDEX idx_member_consents_member ON member_consents(member_id);
DELETE FROM sqlite_sequence WHERE name IN (SELECT name FROM v46_seq);
INSERT INTO sqlite_sequence (name, seq) SELECT name, seq FROM v46_seq;
DROP TABLE v46_seq;
-- 4. Fill the new person columns.
UPDATE volunteers SET user_id = (SELECT user_id FROM member_user_map WHERE member_id = volunteers.member_id)
WHERE member_id IS NOT NULL;
UPDATE member_consents SET user_id = (SELECT user_id FROM member_user_map WHERE member_id = member_consents.member_id)
WHERE member_id IS NOT NULL;
-- The renderer always sent the person's id (users.id) as memberId.
UPDATE medical_certificates SET user_id = CASE
        WHEN EXISTS (SELECT 1 FROM users WHERE id = medical_certificates.member_id) THEN member_id
        ELSE (SELECT user_id FROM member_user_map WHERE member_id = medical_certificates.member_id) END
WHERE member_id IS NOT NULL;
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source)
SELECT mc.association_id, 'MEDICAL_CERTIFICATE_PERSON', 'MedicalCertificate', mc.id, mc.user_id,
       u.last_name || ' ' || u.first_name || ' / ' || m.last_name || ' ' || m.first_name, 'V46'
FROM medical_certificates mc JOIN users u ON u.id = mc.user_id JOIN members m ON m.id = mc.member_id
WHERE lower(trim(u.last_name)) <> lower(trim(m.last_name)) OR lower(trim(u.first_name)) <> lower(trim(m.first_name));
-- A record names one person: member_id or user_id (CHECK). Legacy ids become persons.
-- One record per session and person (idx_attendance_session_user): when the person
-- already has one, or two legacy members became the same person, only the first
-- record moves and the others stay on their legacy member id. Nothing is lost.
UPDATE attendance_records SET user_id = (SELECT user_id FROM member_user_map WHERE member_id = attendance_records.member_id),
                              member_id = NULL
WHERE member_id IS NOT NULL AND member_id IN (SELECT member_id FROM member_user_map)
  AND NOT EXISTS (SELECT 1 FROM attendance_records other
                  WHERE other.session_id = attendance_records.session_id
                    AND other.user_id = (SELECT user_id FROM member_user_map WHERE member_id = attendance_records.member_id))
  AND id = (SELECT min(earliest.id) FROM attendance_records earliest JOIN member_user_map fm ON fm.member_id = earliest.member_id
            WHERE earliest.session_id = attendance_records.session_id
              AND fm.user_id = (SELECT user_id FROM member_user_map WHERE member_id = attendance_records.member_id));
ALTER TABLE attendance_sessions ADD COLUMN instructor_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL;
UPDATE attendance_sessions SET instructor_user_id = (SELECT user_id FROM member_user_map WHERE member_id = attendance_sessions.instructor_id)
WHERE instructor_id IS NOT NULL;
CREATE INDEX idx_attendance_sessions_instructor_user ON attendance_sessions(instructor_user_id);

-- 5. Volunteers get their association: from their shifts, or the only association there is.
UPDATE volunteers SET association_id = (
    SELECT coalesce(a.association_id, e.association_id)
    FROM volunteer_shifts s LEFT JOIN activities a ON a.id = s.activity_id LEFT JOIN events e ON e.id = s.event_id
    WHERE s.volunteer_id = volunteers.id AND coalesce(a.association_id, e.association_id) IS NOT NULL
    ORDER BY s.id LIMIT 1)
WHERE association_id IS NULL;
UPDATE volunteers SET association_id = (SELECT min(id) FROM associations)
WHERE association_id IS NULL AND (SELECT count(*) FROM associations) = 1;
INSERT INTO data_review_items (kind, entity_type, entity_id, related_id, details, source)
SELECT 'VOLUNTEER_WITHOUT_ASSOCIATION', 'Volunteer', v.id, v.user_id, coalesce(u.last_name || ' ' || u.first_name, ''), 'V46'
FROM volunteers v LEFT JOIN users u ON u.id = v.user_id WHERE v.association_id IS NULL;
CREATE INDEX idx_volunteers_user ON volunteers(user_id);
CREATE INDEX idx_volunteers_association ON volunteers(association_id);
CREATE INDEX idx_medical_certificates_user ON medical_certificates(user_id);
CREATE INDEX idx_member_consents_user ON member_consents(user_id);

-- 6. Other cases to check by hand.
-- Same name and birth date, different or missing tax code: probably one person twice.
INSERT INTO data_review_items (kind, entity_type, entity_id, related_id, details, source)
SELECT 'POSSIBLE_DUPLICATE_PERSON', 'User', a.id, b.id, a.last_name || ' ' || a.first_name || ' ' || a.birth_date, 'V46'
FROM users a JOIN users b ON b.id > a.id
     AND lower(trim(a.last_name)) = lower(trim(b.last_name)) AND lower(trim(a.first_name)) = lower(trim(b.first_name))
     AND a.birth_date IS NOT NULL AND a.birth_date = b.birth_date
WHERE NOT EXISTS (SELECT 1 FROM data_review_items d WHERE d.kind = 'POSSIBLE_DUPLICATE_PERSON'
                  AND ((d.entity_id = a.id AND d.related_id = b.id) OR (d.entity_id = b.id AND d.related_id = a.id)));
-- S-17: V18 copied members ids into user_association_id; those presences may name someone else.
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source)
SELECT asm.association_id, 'ASSEMBLY_PARTICIPANT_LEGACY_ID', 'AssemblyParticipant', p.id, p.user_association_id,
       asm.title || ' ' || asm.date, 'V46'
FROM assembly_participants p JOIN assemblies asm ON asm.id = p.assembly_id
WHERE p.member_id IS NOT NULL AND p.user_association_id = p.member_id;

-- 7. Membership exit, and the legal members register (libro soci).
ALTER TABLE user_associations ADD COLUMN exit_date DATE;
ALTER TABLE user_associations ADD COLUMN exit_reason TEXT;

CREATE TABLE membership_register (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    association_id INTEGER NOT NULL,
    user_association_id INTEGER,
    user_id INTEGER,
    register_number INTEGER,
    event TEXT NOT NULL,
    from_status TEXT,
    to_status TEXT,
    effective_date DATE,
    exit_reason TEXT,
    last_name TEXT,
    first_name TEXT,
    tax_code TEXT,
    birth_date DATE,
    card_number TEXT,
    note TEXT,
    recorded_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_membership_register_association ON membership_register(association_id, register_number);
CREATE INDEX idx_membership_register_membership ON membership_register(user_association_id);

-- Existing memberships open the register, in order of admission.
INSERT INTO membership_register (association_id, user_association_id, user_id, register_number, event, to_status,
                                 effective_date, last_name, first_name, tax_code, birth_date, card_number, note)
SELECT ua.association_id, ua.id, ua.user_id,
       row_number() OVER (PARTITION BY ua.association_id ORDER BY coalesce(ua.join_date, ua.created_at), ua.id),
       'ADMISSION', 'ACTIVE', ua.join_date, u.last_name, u.first_name, u.tax_code, u.birth_date,
       ua.membership_card_number, 'MIGRATION'
FROM user_associations ua JOIN users u ON u.id = ua.user_id
ORDER BY ua.association_id, coalesce(ua.join_date, ua.created_at), ua.id;
INSERT INTO membership_register (association_id, user_association_id, user_id, register_number, event, from_status,
                                 to_status, last_name, first_name, tax_code, birth_date, card_number, note)
SELECT r.association_id, r.user_association_id, r.user_id, r.register_number,
       CASE WHEN ua.status IN ('RESIGNED', 'EXCLUDED', 'DECEASED') THEN 'EXIT' ELSE 'STATUS_CHANGE' END,
       'ACTIVE', ua.status, r.last_name, r.first_name, r.tax_code, r.birth_date, r.card_number, 'MIGRATION'
FROM membership_register r JOIN user_associations ua ON ua.id = r.user_association_id
WHERE r.event = 'ADMISSION' AND coalesce(ua.status, 'ACTIVE') <> 'ACTIVE';

-- From now on the database writes the register in the same transaction as every
-- membership change, whatever path made it (UI, import, nightly expiry, SQL).
CREATE TRIGGER membership_register_admission AFTER INSERT ON user_associations
BEGIN
    INSERT INTO membership_register (association_id, user_association_id, user_id, register_number, event, to_status,
                                     effective_date, last_name, first_name, tax_code, birth_date, card_number)
    VALUES (NEW.association_id, NEW.id, NEW.user_id,
            (SELECT coalesce(max(register_number), 0) + 1 FROM membership_register WHERE association_id = NEW.association_id),
            'ADMISSION', NEW.status, coalesce(NEW.join_date, (date('now', 'localtime') || ' 00:00:00.000')),
            (SELECT last_name FROM users WHERE id = NEW.user_id), (SELECT first_name FROM users WHERE id = NEW.user_id),
            (SELECT tax_code FROM users WHERE id = NEW.user_id), (SELECT birth_date FROM users WHERE id = NEW.user_id),
            NEW.membership_card_number);
END;

CREATE TRIGGER membership_register_status AFTER UPDATE OF status ON user_associations
WHEN OLD.status IS NOT NEW.status
BEGIN
    INSERT INTO membership_register (association_id, user_association_id, user_id, register_number, event, from_status,
                                     to_status, effective_date, exit_reason, last_name, first_name, tax_code, birth_date, card_number)
    VALUES (NEW.association_id, NEW.id, NEW.user_id,
            (SELECT register_number FROM membership_register WHERE user_association_id = NEW.id ORDER BY id LIMIT 1),
            CASE WHEN NEW.status IN ('RESIGNED', 'EXCLUDED', 'DECEASED') THEN 'EXIT'
                 WHEN OLD.status IN ('RESIGNED', 'EXCLUDED', 'DECEASED') THEN 'REINSTATEMENT'
                 ELSE 'STATUS_CHANGE' END,
            OLD.status, NEW.status,
            CASE WHEN NEW.status IN ('RESIGNED', 'EXCLUDED', 'DECEASED') THEN coalesce(NEW.exit_date, (date('now', 'localtime') || ' 00:00:00.000')) ELSE (date('now', 'localtime') || ' 00:00:00.000') END,
            CASE WHEN NEW.status IN ('RESIGNED', 'EXCLUDED', 'DECEASED') THEN coalesce(NEW.exit_reason, NEW.status) END,
            (SELECT last_name FROM users WHERE id = NEW.user_id), (SELECT first_name FROM users WHERE id = NEW.user_id),
            (SELECT tax_code FROM users WHERE id = NEW.user_id), (SELECT birth_date FROM users WHERE id = NEW.user_id),
            NEW.membership_card_number);
END;

CREATE TRIGGER membership_register_renewal AFTER UPDATE OF last_renewal_date ON user_associations
WHEN NEW.last_renewal_date IS NOT NULL AND OLD.last_renewal_date IS NOT NEW.last_renewal_date
BEGIN
    INSERT INTO membership_register (association_id, user_association_id, user_id, register_number, event, from_status,
                                     to_status, effective_date, last_name, first_name, tax_code, birth_date, card_number)
    VALUES (NEW.association_id, NEW.id, NEW.user_id,
            (SELECT register_number FROM membership_register WHERE user_association_id = NEW.id ORDER BY id LIMIT 1),
            'RENEWAL', NEW.status, NEW.status, NEW.last_renewal_date,
            (SELECT last_name FROM users WHERE id = NEW.user_id), (SELECT first_name FROM users WHERE id = NEW.user_id),
            (SELECT tax_code FROM users WHERE id = NEW.user_id), (SELECT birth_date FROM users WHERE id = NEW.user_id),
            NEW.membership_card_number);
END;

-- A merge moves a membership to the surviving person.
CREATE TRIGGER membership_register_person_moved AFTER UPDATE OF user_id ON user_associations
WHEN OLD.user_id IS NOT NEW.user_id
BEGIN
    INSERT INTO membership_register (association_id, user_association_id, user_id, register_number, event, from_status,
                                     to_status, effective_date, last_name, first_name, tax_code, birth_date, card_number, note)
    VALUES (NEW.association_id, NEW.id, NEW.user_id,
            (SELECT register_number FROM membership_register WHERE user_association_id = NEW.id ORDER BY id LIMIT 1),
            'PERSON_DATA', NEW.status, NEW.status, (date('now', 'localtime') || ' 00:00:00.000'),
            (SELECT last_name FROM users WHERE id = NEW.user_id), (SELECT first_name FROM users WHERE id = NEW.user_id),
            (SELECT tax_code FROM users WHERE id = NEW.user_id), (SELECT birth_date FROM users WHERE id = NEW.user_id),
            NEW.membership_card_number, 'MERGE');
END;

-- Deleting a membership row (a data-entry fix) never erases it from the register.
-- The person may already be gone (cascade): the last known data is kept.
CREATE TRIGGER membership_register_removed AFTER DELETE ON user_associations
BEGIN
    INSERT INTO membership_register (association_id, user_association_id, user_id, register_number, event, from_status,
                                     effective_date, exit_reason, last_name, first_name, tax_code, birth_date, card_number)
    VALUES (OLD.association_id, OLD.id, OLD.user_id,
            (SELECT register_number FROM membership_register WHERE user_association_id = OLD.id ORDER BY id LIMIT 1),
            CASE WHEN OLD.status IN ('RESIGNED', 'EXCLUDED', 'DECEASED') THEN 'REMOVED' ELSE 'EXIT' END,
            OLD.status, coalesce(OLD.exit_date, (date('now', 'localtime') || ' 00:00:00.000')),
            CASE WHEN OLD.status IN ('RESIGNED', 'EXCLUDED', 'DECEASED') THEN coalesce(OLD.exit_reason, OLD.status) ELSE 'REMOVED' END,
            (SELECT last_name FROM membership_register WHERE user_association_id = OLD.id ORDER BY id DESC LIMIT 1),
            (SELECT first_name FROM membership_register WHERE user_association_id = OLD.id ORDER BY id DESC LIMIT 1),
            (SELECT tax_code FROM membership_register WHERE user_association_id = OLD.id ORDER BY id DESC LIMIT 1),
            (SELECT birth_date FROM membership_register WHERE user_association_id = OLD.id ORDER BY id DESC LIMIT 1),
            OLD.membership_card_number);
END;

-- A change of name, tax code or birth date is recorded for each membership of the person.
CREATE TRIGGER membership_register_person_data AFTER UPDATE OF first_name, last_name, tax_code, birth_date ON users
WHEN OLD.first_name IS NOT NEW.first_name OR OLD.last_name IS NOT NEW.last_name
     OR OLD.tax_code IS NOT NEW.tax_code OR OLD.birth_date IS NOT NEW.birth_date
BEGIN
    INSERT INTO membership_register (association_id, user_association_id, user_id, register_number, event, from_status,
                                     to_status, effective_date, last_name, first_name, tax_code, birth_date, card_number)
    SELECT ua.association_id, ua.id, NEW.id,
           (SELECT register_number FROM membership_register WHERE user_association_id = ua.id ORDER BY id LIMIT 1),
           'PERSON_DATA', ua.status, ua.status, (date('now', 'localtime') || ' 00:00:00.000'),
           NEW.last_name, NEW.first_name, NEW.tax_code, NEW.birth_date, ua.membership_card_number
    FROM user_associations ua WHERE ua.user_id = NEW.id;
END;

-- The register is append-only, like audit_log (V42).
CREATE TRIGGER membership_register_no_update BEFORE UPDATE ON membership_register
BEGIN
    SELECT RAISE(ABORT, 'membership_register is append-only');
END;
CREATE TRIGGER membership_register_no_delete BEFORE DELETE ON membership_register
BEGIN
    SELECT RAISE(ABORT, 'membership_register is append-only');
END;

