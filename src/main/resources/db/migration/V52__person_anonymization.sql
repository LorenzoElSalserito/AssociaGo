-- B-57 (TRD-DAT-034, CMP-006): soft anonymization of a person (ADR-007). The row and its id stay, so
-- accounting entries, the legal members register and the audit log keep their references; names,
-- contacts and the tax code are replaced or emptied. anonymized_at (UTC) marks the person as done:
-- the record can no longer be edited and the retention check skips it.
ALTER TABLE users ADD COLUMN anonymized_at DATETIME;

-- The members register is kept as the law requires it: anonymizing a person must not write a
-- PERSON_DATA line, or the register would show the placeholder instead of the member's name.
-- anonymized_at is set in the same UPDATE as the names, so NEW carries it.
DROP TRIGGER membership_register_person_data;
CREATE TRIGGER membership_register_person_data AFTER UPDATE OF first_name, last_name, tax_code, birth_date ON users
WHEN NEW.anonymized_at IS NULL
     AND (OLD.first_name IS NOT NEW.first_name OR OLD.last_name IS NOT NEW.last_name
          OR OLD.tax_code IS NOT NEW.tax_code OR OLD.birth_date IS NOT NEW.birth_date)
BEGIN
    INSERT INTO membership_register (association_id, user_association_id, user_id, register_number, event, from_status,
                                     to_status, effective_date, last_name, first_name, tax_code, birth_date, card_number)
    SELECT ua.association_id, ua.id, NEW.id,
           (SELECT register_number FROM membership_register WHERE user_association_id = ua.id ORDER BY id LIMIT 1),
           'PERSON_DATA', ua.status, ua.status, (date('now', 'localtime') || ' 00:00:00.000'),
           NEW.last_name, NEW.first_name, NEW.tax_code, NEW.birth_date, ua.membership_card_number
    FROM user_associations ua WHERE ua.user_id = NEW.id;
END;
