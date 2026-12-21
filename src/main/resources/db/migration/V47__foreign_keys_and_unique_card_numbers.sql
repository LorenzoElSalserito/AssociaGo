-- B-16 / BACKEND_SCHEMA S-08 (DAT-007): foreign keys on the references that had
-- none, and B-22 / S-16: unique association slug and membership card number.
-- Generated from the schema at V46 (rebuilt tables keep their definition word for
-- word; the new keys are appended). Backward compatible, nothing is lost:
--   * a reference to a row that no longer exists is cleared (NULL) and its old
--     value kept in data_review_items (DANGLING_REFERENCE);
--   * assemblies and inventory items without a valid association (DEFAULT 0)
--     keep a NULL association and go to the guided step ROW_WITHOUT_ASSOCIATION;
--   * a row whose required parent no longer exists is not put back in its table:
--     it is kept whole, as JSON, in parked_rows and listed in the review (PARKED_ROW);
--   * duplicate card numbers in one association: the first membership keeps the
--     number, the others go to the guided step DUPLICATE_CARD_NUMBER.
-- Tables pointing to a rebuilt table are copied and recreated unchanged: with
-- foreign keys on, dropping their parent would delete or block their rows.

CREATE TABLE parked_rows (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    association_id INTEGER,
    table_name TEXT NOT NULL,
    row_id INTEGER,
    reason TEXT NOT NULL,
    data TEXT NOT NULL,
    source TEXT,
    parked_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_parked_rows_association ON parked_rows(association_id);

-- 1. Unique association slug (S-16). Later duplicates get their id appended.
UPDATE associations SET slug = slug || '-' || id
WHERE id NOT IN (SELECT min(id) FROM associations GROUP BY slug);
CREATE UNIQUE INDEX ux_associations_slug ON associations(slug);

-- 2. One card number per association (S-16). An empty number is no number.
UPDATE user_associations SET membership_card_number = NULL WHERE trim(membership_card_number) = '';
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source)
SELECT ua.association_id, 'DUPLICATE_CARD_NUMBER', 'UserAssociation', ua.id, ua.user_id, ua.membership_card_number, 'V47'
FROM user_associations ua
WHERE ua.membership_card_number IS NOT NULL
  AND ua.id <> (SELECT min(o.id) FROM user_associations o
                WHERE o.association_id = ua.association_id
                  AND upper(trim(o.membership_card_number)) = upper(trim(ua.membership_card_number)));
UPDATE user_associations SET membership_card_number = NULL
WHERE id IN (SELECT entity_id FROM data_review_items WHERE kind = 'DUPLICATE_CARD_NUMBER' AND source = 'V47');
CREATE UNIQUE INDEX ux_user_associations_card ON user_associations(association_id, membership_card_number)
    WHERE membership_card_number IS NOT NULL;

-- 3. Copies of the tables to rebuild (accounts, activity_instructors, activity_participants, activity_schedules, assemblies, assembly_documents, assembly_participants, assembly_votes, event_participants, inventory_items, inventory_loans, invoices, journal_entries, notifications, payment_methods, transactions, volunteer_expenses) and of the tables pointing to them (assembly_motions, cash_register_entries, journal_entry_lines, payments).
CREATE TABLE v47_seq AS SELECT name, seq FROM sqlite_sequence WHERE name IN ('accounts', 'activity_instructors', 'activity_participants', 'activity_schedules', 'assemblies', 'assembly_documents', 'assembly_motions', 'assembly_participants', 'assembly_votes', 'cash_register_entries', 'event_participants', 'inventory_items', 'inventory_loans', 'invoices', 'journal_entries', 'journal_entry_lines', 'notifications', 'payment_methods', 'payments', 'transactions', 'volunteer_expenses');

CREATE TABLE accounts_v47 AS SELECT * FROM accounts;
CREATE TABLE activity_instructors_v47 AS SELECT * FROM activity_instructors;
CREATE TABLE activity_participants_v47 AS SELECT * FROM activity_participants;
CREATE TABLE activity_schedules_v47 AS SELECT * FROM activity_schedules;
CREATE TABLE assemblies_v47 AS SELECT * FROM assemblies;
CREATE TABLE assembly_documents_v47 AS SELECT * FROM assembly_documents;
CREATE TABLE assembly_motions_v47 AS SELECT * FROM assembly_motions;
CREATE TABLE assembly_participants_v47 AS SELECT * FROM assembly_participants;
CREATE TABLE assembly_votes_v47 AS SELECT * FROM assembly_votes;
CREATE TABLE cash_register_entries_v47 AS SELECT * FROM cash_register_entries;
CREATE TABLE event_participants_v47 AS SELECT * FROM event_participants;
CREATE TABLE inventory_items_v47 AS SELECT * FROM inventory_items;
CREATE TABLE inventory_loans_v47 AS SELECT * FROM inventory_loans;
CREATE TABLE invoices_v47 AS SELECT * FROM invoices;
CREATE TABLE journal_entries_v47 AS SELECT * FROM journal_entries;
CREATE TABLE journal_entry_lines_v47 AS SELECT * FROM journal_entry_lines;
CREATE TABLE notifications_v47 AS SELECT * FROM notifications;
CREATE TABLE payment_methods_v47 AS SELECT * FROM payment_methods;
CREATE TABLE payments_v47 AS SELECT * FROM payments;
CREATE TABLE transactions_v47 AS SELECT * FROM transactions;
CREATE TABLE volunteer_expenses_v47 AS SELECT * FROM volunteer_expenses;

-- 4. Drop, referencing tables first.
DROP TABLE volunteer_expenses;
DROP TABLE payments;
DROP TABLE payment_methods;
DROP TABLE notifications;
DROP TABLE journal_entry_lines;
DROP TABLE journal_entries;
DROP TABLE invoices;
DROP TABLE inventory_loans;
DROP TABLE inventory_items;
DROP TABLE event_participants;
DROP TABLE cash_register_entries;
DROP TABLE transactions;
DROP TABLE assembly_votes;
DROP TABLE assembly_participants;
DROP TABLE assembly_motions;
DROP TABLE assembly_documents;
DROP TABLE assemblies;
DROP TABLE activity_schedules;
DROP TABLE activity_participants;
DROP TABLE activity_instructors;
DROP TABLE accounts;

-- 5. Recreate and refill, parents first.

-- accounts
CREATE TABLE accounts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    association_id INTEGER NOT NULL,
    code TEXT NOT NULL,
    name TEXT NOT NULL,
    type TEXT NOT NULL,
    parent_account_id INTEGER,
    balance DECIMAL(19,2) DEFAULT 0.00,
    is_active BOOLEAN DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (association_id) REFERENCES associations(id) ON DELETE CASCADE,
    FOREIGN KEY (parent_account_id) REFERENCES accounts(id) ON DELETE SET NULL
);
INSERT INTO parked_rows (association_id, table_name, row_id, reason, data, source)
SELECT (SELECT id FROM associations WHERE id = c.association_id), 'accounts', c.id, CASE WHEN NOT EXISTS (SELECT 1 FROM associations p WHERE p.id = c.association_id) THEN 'association_id -> associations ' || coalesce(c.association_id, 'NULL') || '; ' ELSE '' END, json_object('id', c.id, 'association_id', c.association_id, 'code', c.code, 'name', c.name, 'type', c.type, 'parent_account_id', c.parent_account_id, 'balance', c.balance, 'is_active', c.is_active, 'created_at', c.created_at, 'updated_at', c.updated_at), 'V47' FROM accounts_v47 c WHERE NOT EXISTS (SELECT 1 FROM associations p WHERE p.id = c.association_id);
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source)
SELECT association_id, 'PARKED_ROW', table_name, row_id, id, reason, 'V47' FROM parked_rows WHERE table_name = 'accounts' AND source = 'V47';
INSERT INTO accounts (id, association_id, code, name, type, parent_account_id, balance, is_active, created_at, updated_at)
SELECT c.id, c.association_id, c.code, c.name, c.type, NULL, c.balance, c.is_active, c.created_at, c.updated_at
FROM accounts_v47 c WHERE NOT (NOT EXISTS (SELECT 1 FROM associations p WHERE p.id = c.association_id));
UPDATE accounts SET parent_account_id = (SELECT c.parent_account_id FROM accounts_v47 c WHERE c.id = accounts.id)
WHERE EXISTS (SELECT 1 FROM accounts_v47 c JOIN accounts p ON p.id = c.parent_account_id WHERE c.id = accounts.id);
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source)
SELECT (SELECT id FROM associations WHERE id = c.association_id), 'DANGLING_REFERENCE', 'accounts', c.id, c.parent_account_id, 'parent_account_id -> accounts', 'V47'
FROM accounts_v47 c WHERE NOT (NOT EXISTS (SELECT 1 FROM associations p WHERE p.id = c.association_id)) AND c.parent_account_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM accounts p WHERE p.id = c.parent_account_id);

-- activity_instructors
CREATE TABLE "activity_instructors" (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    activity_id INTEGER NOT NULL,
    user_id INTEGER,
    role TEXT DEFAULT 'INSTRUCTOR',
    notes TEXT, certifications TEXT, compensation DECIMAL(10,2), compensation_type TEXT, user_association_id INTEGER, first_name TEXT, last_name TEXT, email TEXT, phone TEXT, specialization TEXT, is_active BOOLEAN DEFAULT 1, created_at DATETIME DEFAULT CURRENT_TIMESTAMP, updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (activity_id) REFERENCES activities(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (user_association_id) REFERENCES user_associations(id) ON DELETE SET NULL
);
INSERT INTO parked_rows (association_id, table_name, row_id, reason, data, source)
SELECT (SELECT association_id FROM activities WHERE id = c.activity_id), 'activity_instructors', c.id, CASE WHEN NOT EXISTS (SELECT 1 FROM activities p WHERE p.id = c.activity_id) THEN 'activity_id -> activities ' || coalesce(c.activity_id, 'NULL') || '; ' ELSE '' END, json_object('id', c.id, 'activity_id', c.activity_id, 'user_id', c.user_id, 'role', c.role, 'notes', c.notes, 'certifications', c.certifications, 'compensation', c.compensation, 'compensation_type', c.compensation_type, 'user_association_id', c.user_association_id, 'first_name', c.first_name, 'last_name', c.last_name, 'email', c.email, 'phone', c.phone, 'specialization', c.specialization, 'is_active', c.is_active, 'created_at', c.created_at, 'updated_at', c.updated_at), 'V47' FROM activity_instructors_v47 c WHERE NOT EXISTS (SELECT 1 FROM activities p WHERE p.id = c.activity_id);
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source)
SELECT association_id, 'PARKED_ROW', table_name, row_id, id, reason, 'V47' FROM parked_rows WHERE table_name = 'activity_instructors' AND source = 'V47';
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT association_id FROM activities WHERE id = c.activity_id), 'DANGLING_REFERENCE', 'activity_instructors', c.id, c.user_id, 'user_id -> users', 'V47', 'OPEN', NULL
FROM activity_instructors_v47 c WHERE NOT (NOT EXISTS (SELECT 1 FROM activities p WHERE p.id = c.activity_id)) AND c.user_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM users p WHERE p.id = c.user_id);
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT association_id FROM activities WHERE id = c.activity_id), 'DANGLING_REFERENCE', 'activity_instructors', c.id, c.user_association_id, 'user_association_id -> user_associations', 'V47', 'OPEN', NULL
FROM activity_instructors_v47 c WHERE NOT (NOT EXISTS (SELECT 1 FROM activities p WHERE p.id = c.activity_id)) AND c.user_association_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM user_associations p WHERE p.id = c.user_association_id);
INSERT INTO activity_instructors (id, activity_id, user_id, role, notes, certifications, compensation, compensation_type, user_association_id, first_name, last_name, email, phone, specialization, is_active, created_at, updated_at)
SELECT c.id, c.activity_id, CASE WHEN EXISTS (SELECT 1 FROM users p WHERE p.id = c.user_id) THEN c.user_id END, c.role, c.notes, c.certifications, c.compensation, c.compensation_type, CASE WHEN EXISTS (SELECT 1 FROM user_associations p WHERE p.id = c.user_association_id) THEN c.user_association_id END, c.first_name, c.last_name, c.email, c.phone, c.specialization, c.is_active, c.created_at, c.updated_at
FROM activity_instructors_v47 c WHERE NOT (NOT EXISTS (SELECT 1 FROM activities p WHERE p.id = c.activity_id));

-- invoices
CREATE TABLE "invoices" (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    association_id INTEGER NOT NULL,
    number TEXT NOT NULL,
    date DATE,
    due_date DATE,
    recipient_name TEXT,
    recipient_tax_code TEXT,
    recipient_address TEXT,
    recipient_email TEXT,
    user_id INTEGER,
    total_amount DECIMAL(10, 2),
    status TEXT DEFAULT 'DRAFT',
    notes TEXT,
    pdf_path TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP, user_association_id INTEGER REFERENCES user_associations(id), type TEXT DEFAULT 'OTHER', event_id INTEGER, activity_id INTEGER, description TEXT, amount DECIMAL(10, 2), issue_date DATE, is_paid BOOLEAN DEFAULT 0, payment_date DATE, file_path TEXT, is_cancelled BOOLEAN DEFAULT 0, cancellation_reason TEXT,
    FOREIGN KEY (association_id) REFERENCES associations(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    UNIQUE(association_id, number),
    FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE SET NULL,
    FOREIGN KEY (activity_id) REFERENCES activities(id) ON DELETE SET NULL
);
INSERT INTO parked_rows (association_id, table_name, row_id, reason, data, source)
SELECT (SELECT id FROM associations WHERE id = c.association_id), 'invoices', c.id, CASE WHEN NOT EXISTS (SELECT 1 FROM associations p WHERE p.id = c.association_id) THEN 'association_id -> associations ' || coalesce(c.association_id, 'NULL') || '; ' ELSE '' END, json_object('id', c.id, 'association_id', c.association_id, 'number', c.number, 'date', c.date, 'due_date', c.due_date, 'recipient_name', c.recipient_name, 'recipient_tax_code', c.recipient_tax_code, 'recipient_address', c.recipient_address, 'recipient_email', c.recipient_email, 'user_id', c.user_id, 'total_amount', c.total_amount, 'status', c.status, 'notes', c.notes, 'pdf_path', c.pdf_path, 'created_at', c.created_at, 'updated_at', c.updated_at, 'user_association_id', c.user_association_id, 'type', c.type, 'event_id', c.event_id, 'activity_id', c.activity_id, 'description', c.description, 'amount', c.amount, 'issue_date', c.issue_date, 'is_paid', c.is_paid, 'payment_date', c.payment_date, 'file_path', c.file_path, 'is_cancelled', c.is_cancelled, 'cancellation_reason', c.cancellation_reason), 'V47' FROM invoices_v47 c WHERE NOT EXISTS (SELECT 1 FROM associations p WHERE p.id = c.association_id);
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source)
SELECT association_id, 'PARKED_ROW', table_name, row_id, id, reason, 'V47' FROM parked_rows WHERE table_name = 'invoices' AND source = 'V47';
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT id FROM associations WHERE id = c.association_id), 'DANGLING_REFERENCE', 'invoices', c.id, c.user_id, 'user_id -> users', 'V47', 'OPEN', NULL
FROM invoices_v47 c WHERE NOT (NOT EXISTS (SELECT 1 FROM associations p WHERE p.id = c.association_id)) AND c.user_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM users p WHERE p.id = c.user_id);
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT id FROM associations WHERE id = c.association_id), 'DANGLING_REFERENCE', 'invoices', c.id, c.user_association_id, 'user_association_id -> user_associations', 'V47', 'OPEN', NULL
FROM invoices_v47 c WHERE NOT (NOT EXISTS (SELECT 1 FROM associations p WHERE p.id = c.association_id)) AND c.user_association_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM user_associations p WHERE p.id = c.user_association_id);
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT id FROM associations WHERE id = c.association_id), 'DANGLING_REFERENCE', 'invoices', c.id, c.event_id, 'event_id -> events', 'V47', 'OPEN', NULL
FROM invoices_v47 c WHERE NOT (NOT EXISTS (SELECT 1 FROM associations p WHERE p.id = c.association_id)) AND c.event_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM events p WHERE p.id = c.event_id);
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT id FROM associations WHERE id = c.association_id), 'DANGLING_REFERENCE', 'invoices', c.id, c.activity_id, 'activity_id -> activities', 'V47', 'OPEN', NULL
FROM invoices_v47 c WHERE NOT (NOT EXISTS (SELECT 1 FROM associations p WHERE p.id = c.association_id)) AND c.activity_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM activities p WHERE p.id = c.activity_id);
INSERT INTO invoices (id, association_id, number, date, due_date, recipient_name, recipient_tax_code, recipient_address, recipient_email, user_id, total_amount, status, notes, pdf_path, created_at, updated_at, user_association_id, type, event_id, activity_id, description, amount, issue_date, is_paid, payment_date, file_path, is_cancelled, cancellation_reason)
SELECT c.id, c.association_id, c.number, c.date, c.due_date, c.recipient_name, c.recipient_tax_code, c.recipient_address, c.recipient_email, CASE WHEN EXISTS (SELECT 1 FROM users p WHERE p.id = c.user_id) THEN c.user_id END, c.total_amount, c.status, c.notes, c.pdf_path, c.created_at, c.updated_at, CASE WHEN EXISTS (SELECT 1 FROM user_associations p WHERE p.id = c.user_association_id) THEN c.user_association_id END, c.type, CASE WHEN EXISTS (SELECT 1 FROM events p WHERE p.id = c.event_id) THEN c.event_id END, CASE WHEN EXISTS (SELECT 1 FROM activities p WHERE p.id = c.activity_id) THEN c.activity_id END, c.description, c.amount, c.issue_date, c.is_paid, c.payment_date, c.file_path, c.is_cancelled, c.cancellation_reason
FROM invoices_v47 c WHERE NOT (NOT EXISTS (SELECT 1 FROM associations p WHERE p.id = c.association_id));

-- activity_participants
CREATE TABLE activity_participants (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    activity_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    registration_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    status TEXT DEFAULT 'REGISTERED', -- 'REGISTERED', 'WAITLIST', 'CANCELLED', 'COMPLETED'
    payment_status TEXT DEFAULT 'PENDING', -- 'PENDING', 'PAID', 'PARTIAL', 'REFUNDED'
    amount_paid DECIMAL(10, 2) DEFAULT 0.00,
    notes TEXT, cancellation_date DATE, cancellation_reason TEXT, coupon_code TEXT, discount_amount DECIMAL(10,2) DEFAULT 0.00, discount_type TEXT, expiration_date DATE, invoice_id INTEGER, original_amount DECIMAL(10,2) DEFAULT 0.00, is_paid BOOLEAN DEFAULT 0, payment_method TEXT, payment_date DATE, is_active BOOLEAN DEFAULT 1, created_at DATETIME DEFAULT CURRENT_TIMESTAMP, updated_at DATETIME DEFAULT CURRENT_TIMESTAMP, coupon_id INTEGER REFERENCES coupons(id) ON DELETE SET NULL, amount_due DECIMAL(10, 2),
    FOREIGN KEY (activity_id) REFERENCES activities(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE(activity_id, user_id),
    FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE SET NULL
);
INSERT INTO parked_rows (association_id, table_name, row_id, reason, data, source)
SELECT (SELECT association_id FROM activities WHERE id = c.activity_id), 'activity_participants', c.id, CASE WHEN NOT EXISTS (SELECT 1 FROM users p WHERE p.id = c.user_id) THEN 'user_id -> users ' || coalesce(c.user_id, 'NULL') || '; ' ELSE '' END || CASE WHEN NOT EXISTS (SELECT 1 FROM activities p WHERE p.id = c.activity_id) THEN 'activity_id -> activities ' || coalesce(c.activity_id, 'NULL') || '; ' ELSE '' END, json_object('id', c.id, 'activity_id', c.activity_id, 'user_id', c.user_id, 'registration_date', c.registration_date, 'status', c.status, 'payment_status', c.payment_status, 'amount_paid', c.amount_paid, 'notes', c.notes, 'cancellation_date', c.cancellation_date, 'cancellation_reason', c.cancellation_reason, 'coupon_code', c.coupon_code, 'discount_amount', c.discount_amount, 'discount_type', c.discount_type, 'expiration_date', c.expiration_date, 'invoice_id', c.invoice_id, 'original_amount', c.original_amount, 'is_paid', c.is_paid, 'payment_method', c.payment_method, 'payment_date', c.payment_date, 'is_active', c.is_active, 'created_at', c.created_at, 'updated_at', c.updated_at, 'coupon_id', c.coupon_id, 'amount_due', c.amount_due), 'V47' FROM activity_participants_v47 c WHERE NOT EXISTS (SELECT 1 FROM users p WHERE p.id = c.user_id) OR NOT EXISTS (SELECT 1 FROM activities p WHERE p.id = c.activity_id);
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source)
SELECT association_id, 'PARKED_ROW', table_name, row_id, id, reason, 'V47' FROM parked_rows WHERE table_name = 'activity_participants' AND source = 'V47';
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT association_id FROM activities WHERE id = c.activity_id), 'DANGLING_REFERENCE', 'activity_participants', c.id, c.coupon_id, 'coupon_id -> coupons', 'V47', 'OPEN', NULL
FROM activity_participants_v47 c WHERE NOT (NOT EXISTS (SELECT 1 FROM users p WHERE p.id = c.user_id) OR NOT EXISTS (SELECT 1 FROM activities p WHERE p.id = c.activity_id)) AND c.coupon_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM coupons p WHERE p.id = c.coupon_id);
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT association_id FROM activities WHERE id = c.activity_id), 'DANGLING_REFERENCE', 'activity_participants', c.id, c.invoice_id, 'invoice_id -> invoices', 'V47', 'OPEN', NULL
FROM activity_participants_v47 c WHERE NOT (NOT EXISTS (SELECT 1 FROM users p WHERE p.id = c.user_id) OR NOT EXISTS (SELECT 1 FROM activities p WHERE p.id = c.activity_id)) AND c.invoice_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM invoices p WHERE p.id = c.invoice_id);
INSERT INTO activity_participants (id, activity_id, user_id, registration_date, status, payment_status, amount_paid, notes, cancellation_date, cancellation_reason, coupon_code, discount_amount, discount_type, expiration_date, invoice_id, original_amount, is_paid, payment_method, payment_date, is_active, created_at, updated_at, coupon_id, amount_due)
SELECT c.id, c.activity_id, c.user_id, c.registration_date, c.status, c.payment_status, c.amount_paid, c.notes, c.cancellation_date, c.cancellation_reason, c.coupon_code, c.discount_amount, c.discount_type, c.expiration_date, CASE WHEN EXISTS (SELECT 1 FROM invoices p WHERE p.id = c.invoice_id) THEN c.invoice_id END, c.original_amount, c.is_paid, c.payment_method, c.payment_date, c.is_active, c.created_at, c.updated_at, CASE WHEN EXISTS (SELECT 1 FROM coupons p WHERE p.id = c.coupon_id) THEN c.coupon_id END, c.amount_due
FROM activity_participants_v47 c WHERE NOT (NOT EXISTS (SELECT 1 FROM users p WHERE p.id = c.user_id) OR NOT EXISTS (SELECT 1 FROM activities p WHERE p.id = c.activity_id));

-- activity_schedules
CREATE TABLE activity_schedules (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    activity_id INTEGER NOT NULL,
    day_of_week INTEGER NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    instructor_id INTEGER,
    location TEXT,
    notes TEXT,
    is_active BOOLEAN DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (activity_id) REFERENCES activities(id) ON DELETE CASCADE
);
INSERT INTO parked_rows (association_id, table_name, row_id, reason, data, source)
SELECT (SELECT association_id FROM activities WHERE id = c.activity_id), 'activity_schedules', c.id, CASE WHEN NOT EXISTS (SELECT 1 FROM activities p WHERE p.id = c.activity_id) THEN 'activity_id -> activities ' || coalesce(c.activity_id, 'NULL') || '; ' ELSE '' END, json_object('id', c.id, 'activity_id', c.activity_id, 'day_of_week', c.day_of_week, 'start_time', c.start_time, 'end_time', c.end_time, 'instructor_id', c.instructor_id, 'location', c.location, 'notes', c.notes, 'is_active', c.is_active, 'created_at', c.created_at, 'updated_at', c.updated_at), 'V47' FROM activity_schedules_v47 c WHERE NOT EXISTS (SELECT 1 FROM activities p WHERE p.id = c.activity_id);
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source)
SELECT association_id, 'PARKED_ROW', table_name, row_id, id, reason, 'V47' FROM parked_rows WHERE table_name = 'activity_schedules' AND source = 'V47';
INSERT INTO activity_schedules (id, activity_id, day_of_week, start_time, end_time, instructor_id, location, notes, is_active, created_at, updated_at)
SELECT c.id, c.activity_id, c.day_of_week, c.start_time, c.end_time, c.instructor_id, c.location, c.notes, c.is_active, c.created_at, c.updated_at
FROM activity_schedules_v47 c WHERE NOT (NOT EXISTS (SELECT 1 FROM activities p WHERE p.id = c.activity_id));

-- assemblies
CREATE TABLE assemblies (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT,
    date DATETIME NOT NULL,
    location TEXT,
    type TEXT NOT NULL, -- 'ORDINARY', 'EXTRAORDINARY'
    status TEXT NOT NULL, -- 'DRAFT', 'CALLED', 'IN_PROGRESS', 'CLOSED', 'CANCELLED'
    first_call_quorum REAL,
    second_call_quorum REAL,
    minutes TEXT, -- Verbale
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
, association_id INTEGER, start_time TEXT, end_time TEXT, president TEXT, secretary TEXT, is_quorum_reached BOOLEAN DEFAULT 0, minutes_path TEXT, notes TEXT,
    FOREIGN KEY (association_id) REFERENCES associations(id) ON DELETE CASCADE
);
INSERT INTO data_review_items (kind, entity_type, entity_id, related_id, details, source)
SELECT 'ROW_WITHOUT_ASSOCIATION', 'assemblies', c.id, c.association_id, coalesce(c.title, ''), 'V47'
FROM assemblies_v47 c WHERE NOT (0) AND NOT EXISTS (SELECT 1 FROM associations p WHERE p.id = c.association_id);
INSERT INTO assemblies (id, title, description, date, location, type, status, first_call_quorum, second_call_quorum, minutes, created_at, updated_at, association_id, start_time, end_time, president, secretary, is_quorum_reached, minutes_path, notes)
SELECT c.id, c.title, c.description, c.date, c.location, c.type, c.status, c.first_call_quorum, c.second_call_quorum, c.minutes, c.created_at, c.updated_at, CASE WHEN EXISTS (SELECT 1 FROM associations p WHERE p.id = c.association_id) THEN c.association_id END, c.start_time, c.end_time, c.president, c.secretary, c.is_quorum_reached, c.minutes_path, c.notes
FROM assemblies_v47 c WHERE NOT (0);

-- assembly_documents
CREATE TABLE assembly_documents (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    assembly_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    type TEXT NOT NULL,
    file_path TEXT NOT NULL,
    file_size INTEGER,
    mime_type TEXT,
    description TEXT,
    is_mandatory BOOLEAN DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (assembly_id) REFERENCES assemblies(id) ON DELETE CASCADE
);
INSERT INTO parked_rows (association_id, table_name, row_id, reason, data, source)
SELECT (SELECT association_id FROM assemblies WHERE id = c.assembly_id), 'assembly_documents', c.id, CASE WHEN NOT EXISTS (SELECT 1 FROM assemblies p WHERE p.id = c.assembly_id) THEN 'assembly_id -> assemblies ' || coalesce(c.assembly_id, 'NULL') || '; ' ELSE '' END, json_object('id', c.id, 'assembly_id', c.assembly_id, 'name', c.name, 'type', c.type, 'file_path', c.file_path, 'file_size', c.file_size, 'mime_type', c.mime_type, 'description', c.description, 'is_mandatory', c.is_mandatory, 'created_at', c.created_at), 'V47' FROM assembly_documents_v47 c WHERE NOT EXISTS (SELECT 1 FROM assemblies p WHERE p.id = c.assembly_id);
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source)
SELECT association_id, 'PARKED_ROW', table_name, row_id, id, reason, 'V47' FROM parked_rows WHERE table_name = 'assembly_documents' AND source = 'V47';
INSERT INTO assembly_documents (id, assembly_id, name, type, file_path, file_size, mime_type, description, is_mandatory, created_at)
SELECT c.id, c.assembly_id, c.name, c.type, c.file_path, c.file_size, c.mime_type, c.description, c.is_mandatory, c.created_at
FROM assembly_documents_v47 c WHERE NOT (NOT EXISTS (SELECT 1 FROM assemblies p WHERE p.id = c.assembly_id));

-- assembly_motions
CREATE TABLE assembly_motions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    assembly_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    votes_for INTEGER DEFAULT 0,
    votes_against INTEGER DEFAULT 0,
    votes_abstain INTEGER DEFAULT 0,
    result TEXT, order_number INTEGER, voting_type TEXT DEFAULT 'SIMPLE', is_planned BOOLEAN DEFAULT 1, decision_taken TEXT, decision_summary TEXT, votes_in_favor INTEGER DEFAULT 0, valid_votes INTEGER DEFAULT 0, is_approved BOOLEAN DEFAULT 0, notes TEXT, created_at DATETIME, updated_at DATETIME, -- 'APPROVED', 'REJECTED'
    FOREIGN KEY (assembly_id) REFERENCES assemblies(id) ON DELETE CASCADE
);
INSERT INTO parked_rows (association_id, table_name, row_id, reason, data, source)
SELECT (SELECT association_id FROM assemblies WHERE id = c.assembly_id), 'assembly_motions', c.id, CASE WHEN NOT EXISTS (SELECT 1 FROM assemblies p WHERE p.id = c.assembly_id) THEN 'assembly_id -> assemblies ' || coalesce(c.assembly_id, 'NULL') || '; ' ELSE '' END, json_object('id', c.id, 'assembly_id', c.assembly_id, 'title', c.title, 'description', c.description, 'votes_for', c.votes_for, 'votes_against', c.votes_against, 'votes_abstain', c.votes_abstain, 'result', c.result, 'order_number', c.order_number, 'voting_type', c.voting_type, 'is_planned', c.is_planned, 'decision_taken', c.decision_taken, 'decision_summary', c.decision_summary, 'votes_in_favor', c.votes_in_favor, 'valid_votes', c.valid_votes, 'is_approved', c.is_approved, 'notes', c.notes, 'created_at', c.created_at, 'updated_at', c.updated_at), 'V47' FROM assembly_motions_v47 c WHERE NOT EXISTS (SELECT 1 FROM assemblies p WHERE p.id = c.assembly_id);
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source)
SELECT association_id, 'PARKED_ROW', table_name, row_id, id, reason, 'V47' FROM parked_rows WHERE table_name = 'assembly_motions' AND source = 'V47';
INSERT INTO assembly_motions (id, assembly_id, title, description, votes_for, votes_against, votes_abstain, result, order_number, voting_type, is_planned, decision_taken, decision_summary, votes_in_favor, valid_votes, is_approved, notes, created_at, updated_at)
SELECT c.id, c.assembly_id, c.title, c.description, c.votes_for, c.votes_against, c.votes_abstain, c.result, c.order_number, c.voting_type, c.is_planned, c.decision_taken, c.decision_summary, c.votes_in_favor, c.valid_votes, c.is_approved, c.notes, c.created_at, c.updated_at
FROM assembly_motions_v47 c WHERE NOT (NOT EXISTS (SELECT 1 FROM assemblies p WHERE p.id = c.assembly_id));

-- assembly_participants
CREATE TABLE "assembly_participants" (
 id INTEGER PRIMARY KEY AUTOINCREMENT, assembly_id INTEGER NOT NULL,
 member_id INTEGER, is_present BOOLEAN DEFAULT 0, proxy_member_id INTEGER,
 check_in_time DATETIME, check_out_time DATETIME, user_association_id INTEGER,
 participation_type TEXT, role TEXT, notes TEXT, proxy_receiver_id INTEGER,
 FOREIGN KEY(assembly_id) REFERENCES assemblies(id) ON DELETE CASCADE,
 FOREIGN KEY(member_id) REFERENCES members(id) ON DELETE CASCADE,
 FOREIGN KEY(proxy_member_id) REFERENCES members(id) ON DELETE SET NULL,
    FOREIGN KEY (user_association_id) REFERENCES user_associations(id) ON DELETE NO ACTION,
    FOREIGN KEY (proxy_receiver_id) REFERENCES user_associations(id) ON DELETE SET NULL
);
INSERT INTO parked_rows (association_id, table_name, row_id, reason, data, source)
SELECT (SELECT association_id FROM assemblies WHERE id = c.assembly_id), 'assembly_participants', c.id, CASE WHEN NOT EXISTS (SELECT 1 FROM assemblies p WHERE p.id = c.assembly_id) THEN 'assembly_id -> assemblies ' || coalesce(c.assembly_id, 'NULL') || '; ' ELSE '' END, json_object('id', c.id, 'assembly_id', c.assembly_id, 'member_id', c.member_id, 'is_present', c.is_present, 'proxy_member_id', c.proxy_member_id, 'check_in_time', c.check_in_time, 'check_out_time', c.check_out_time, 'user_association_id', c.user_association_id, 'participation_type', c.participation_type, 'role', c.role, 'notes', c.notes, 'proxy_receiver_id', c.proxy_receiver_id), 'V47' FROM assembly_participants_v47 c WHERE NOT EXISTS (SELECT 1 FROM assemblies p WHERE p.id = c.assembly_id);
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source)
SELECT association_id, 'PARKED_ROW', table_name, row_id, id, reason, 'V47' FROM parked_rows WHERE table_name = 'assembly_participants' AND source = 'V47';
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT association_id FROM assemblies WHERE id = c.assembly_id), 'DANGLING_REFERENCE', 'assembly_participants', c.id, c.proxy_member_id, 'proxy_member_id -> members', 'V47', 'OPEN', NULL
FROM assembly_participants_v47 c WHERE NOT (NOT EXISTS (SELECT 1 FROM assemblies p WHERE p.id = c.assembly_id)) AND c.proxy_member_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM members p WHERE p.id = c.proxy_member_id);
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT association_id FROM assemblies WHERE id = c.assembly_id), 'DANGLING_REFERENCE', 'assembly_participants', c.id, c.member_id, 'member_id -> members', 'V47', 'OPEN', NULL
FROM assembly_participants_v47 c WHERE NOT (NOT EXISTS (SELECT 1 FROM assemblies p WHERE p.id = c.assembly_id)) AND c.member_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM members p WHERE p.id = c.member_id);
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT association_id FROM assemblies WHERE id = c.assembly_id), 'DANGLING_REFERENCE', 'assembly_participants', c.id, c.user_association_id, 'user_association_id -> user_associations', 'V47', 'OPEN', NULL
FROM assembly_participants_v47 c WHERE NOT (NOT EXISTS (SELECT 1 FROM assemblies p WHERE p.id = c.assembly_id)) AND c.user_association_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM user_associations p WHERE p.id = c.user_association_id);
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT association_id FROM assemblies WHERE id = c.assembly_id), 'DANGLING_REFERENCE', 'assembly_participants', c.id, c.proxy_receiver_id, 'proxy_receiver_id -> user_associations', 'V47', 'OPEN', NULL
FROM assembly_participants_v47 c WHERE NOT (NOT EXISTS (SELECT 1 FROM assemblies p WHERE p.id = c.assembly_id)) AND c.proxy_receiver_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM user_associations p WHERE p.id = c.proxy_receiver_id);
INSERT INTO assembly_participants (id, assembly_id, member_id, is_present, proxy_member_id, check_in_time, check_out_time, user_association_id, participation_type, role, notes, proxy_receiver_id)
SELECT c.id, c.assembly_id, CASE WHEN EXISTS (SELECT 1 FROM members p WHERE p.id = c.member_id) THEN c.member_id END, c.is_present, CASE WHEN EXISTS (SELECT 1 FROM members p WHERE p.id = c.proxy_member_id) THEN c.proxy_member_id END, c.check_in_time, c.check_out_time, CASE WHEN EXISTS (SELECT 1 FROM user_associations p WHERE p.id = c.user_association_id) THEN c.user_association_id END, c.participation_type, c.role, c.notes, CASE WHEN EXISTS (SELECT 1 FROM user_associations p WHERE p.id = c.proxy_receiver_id) THEN c.proxy_receiver_id END
FROM assembly_participants_v47 c WHERE NOT (NOT EXISTS (SELECT 1 FROM assemblies p WHERE p.id = c.assembly_id));

-- assembly_votes
CREATE TABLE assembly_votes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    assembly_id INTEGER NOT NULL,
    motion_id INTEGER NOT NULL,
    user_association_id INTEGER NOT NULL,
    vote TEXT NOT NULL,
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (assembly_id) REFERENCES assemblies(id) ON DELETE CASCADE,
    FOREIGN KEY (motion_id) REFERENCES assembly_motions(id) ON DELETE CASCADE,
    FOREIGN KEY (user_association_id) REFERENCES user_associations(id) ON DELETE NO ACTION
);
INSERT INTO parked_rows (association_id, table_name, row_id, reason, data, source)
SELECT (SELECT association_id FROM assemblies WHERE id = c.assembly_id), 'assembly_votes', c.id, CASE WHEN NOT EXISTS (SELECT 1 FROM assemblies p WHERE p.id = c.assembly_id) THEN 'assembly_id -> assemblies ' || coalesce(c.assembly_id, 'NULL') || '; ' ELSE '' END || CASE WHEN NOT EXISTS (SELECT 1 FROM assembly_motions p WHERE p.id = c.motion_id) THEN 'motion_id -> assembly_motions ' || coalesce(c.motion_id, 'NULL') || '; ' ELSE '' END || CASE WHEN NOT EXISTS (SELECT 1 FROM user_associations p WHERE p.id = c.user_association_id) THEN 'user_association_id -> user_associations ' || coalesce(c.user_association_id, 'NULL') || '; ' ELSE '' END, json_object('id', c.id, 'assembly_id', c.assembly_id, 'motion_id', c.motion_id, 'user_association_id', c.user_association_id, 'vote', c.vote, 'notes', c.notes, 'created_at', c.created_at), 'V47' FROM assembly_votes_v47 c WHERE NOT EXISTS (SELECT 1 FROM assemblies p WHERE p.id = c.assembly_id) OR NOT EXISTS (SELECT 1 FROM assembly_motions p WHERE p.id = c.motion_id) OR NOT EXISTS (SELECT 1 FROM user_associations p WHERE p.id = c.user_association_id);
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source)
SELECT association_id, 'PARKED_ROW', table_name, row_id, id, reason, 'V47' FROM parked_rows WHERE table_name = 'assembly_votes' AND source = 'V47';
INSERT INTO assembly_votes (id, assembly_id, motion_id, user_association_id, vote, notes, created_at)
SELECT c.id, c.assembly_id, c.motion_id, c.user_association_id, c.vote, c.notes, c.created_at
FROM assembly_votes_v47 c WHERE NOT (NOT EXISTS (SELECT 1 FROM assemblies p WHERE p.id = c.assembly_id) OR NOT EXISTS (SELECT 1 FROM assembly_motions p WHERE p.id = c.motion_id) OR NOT EXISTS (SELECT 1 FROM user_associations p WHERE p.id = c.user_association_id));

-- inventory_items
CREATE TABLE inventory_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT,
    category TEXT,
    quantity INTEGER DEFAULT 0,
    location TEXT,
    purchase_date DATE,
    purchase_price DECIMAL(10, 2),
    condition TEXT, -- 'NEW', 'GOOD', 'FAIR', 'POOR', 'BROKEN'
    status TEXT DEFAULT 'AVAILABLE', -- 'AVAILABLE', 'IN_USE', 'LOANED', 'LOST', 'DISPOSED'
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
, condition_status TEXT, association_id INTEGER, inventory_code TEXT, acquisition_method TEXT, current_value DECIMAL(10,2), depreciation_years INTEGER, assigned_to INTEGER, photo_path TEXT, notes TEXT,
    FOREIGN KEY (association_id) REFERENCES associations(id) ON DELETE CASCADE,
    FOREIGN KEY (assigned_to) REFERENCES users(id) ON DELETE SET NULL
);
INSERT INTO data_review_items (kind, entity_type, entity_id, related_id, details, source)
SELECT 'ROW_WITHOUT_ASSOCIATION', 'inventory_items', c.id, c.association_id, coalesce(c.name, ''), 'V47'
FROM inventory_items_v47 c WHERE NOT (0) AND NOT EXISTS (SELECT 1 FROM associations p WHERE p.id = c.association_id);
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT id FROM associations WHERE id = c.association_id), 'DANGLING_REFERENCE', 'inventory_items', c.id, c.assigned_to, 'assigned_to -> users', 'V47', 'OPEN', NULL
FROM inventory_items_v47 c WHERE NOT (0) AND c.assigned_to IS NOT NULL AND NOT EXISTS (SELECT 1 FROM users p WHERE p.id = c.assigned_to);
INSERT INTO inventory_items (id, name, description, category, quantity, location, purchase_date, purchase_price, condition, status, created_at, updated_at, condition_status, association_id, inventory_code, acquisition_method, current_value, depreciation_years, assigned_to, photo_path, notes)
SELECT c.id, c.name, c.description, c.category, c.quantity, c.location, c.purchase_date, c.purchase_price, c.condition, c.status, c.created_at, c.updated_at, c.condition_status, CASE WHEN EXISTS (SELECT 1 FROM associations p WHERE p.id = c.association_id) THEN c.association_id END, c.inventory_code, c.acquisition_method, c.current_value, c.depreciation_years, CASE WHEN EXISTS (SELECT 1 FROM users p WHERE p.id = c.assigned_to) THEN c.assigned_to END, c.photo_path, c.notes
FROM inventory_items_v47 c WHERE NOT (0);

-- transactions
CREATE TABLE transactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    association_id INTEGER NOT NULL,
    date DATE NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    type TEXT NOT NULL, -- 'INCOME', 'EXPENSE'
    category_id INTEGER,
    description TEXT,
    payment_method TEXT, -- 'CASH', 'BANK_TRANSFER', 'PAYPAL', 'CARD', 'OTHER'
    reference_id TEXT, -- External reference (e.g., bank transaction ID)
    user_id INTEGER, -- Linked member (optional)
    event_id INTEGER, -- Linked event (optional)
    activity_id INTEGER, -- Linked activity (optional)
    receipt_path TEXT, -- Path to uploaded receipt file
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    created_by INTEGER, category TEXT, membership_id INTEGER, inventory_item_id INTEGER, is_verified BOOLEAN DEFAULT 0, verified_by INTEGER, verified_at DATETIME, is_renewal BOOLEAN DEFAULT 0, renewal_year INTEGER, quota_period TEXT, commission_amount DECIMAL(10,2) DEFAULT 0.00, net_amount DECIMAL(10,2), project_id INTEGER, fund_id INTEGER, cost_center VARCHAR(100), -- User ID who created the record
    FOREIGN KEY (association_id) REFERENCES associations(id) ON DELETE CASCADE,
    FOREIGN KEY (category_id) REFERENCES transaction_categories(id) ON DELETE SET NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE SET NULL,
    FOREIGN KEY (activity_id) REFERENCES activities(id) ON DELETE SET NULL,
    FOREIGN KEY (membership_id) REFERENCES user_associations(id) ON DELETE SET NULL,
    FOREIGN KEY (inventory_item_id) REFERENCES inventory_items(id) ON DELETE SET NULL,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (verified_by) REFERENCES users(id) ON DELETE SET NULL
);
INSERT INTO parked_rows (association_id, table_name, row_id, reason, data, source)
SELECT (SELECT id FROM associations WHERE id = c.association_id), 'transactions', c.id, CASE WHEN NOT EXISTS (SELECT 1 FROM associations p WHERE p.id = c.association_id) THEN 'association_id -> associations ' || coalesce(c.association_id, 'NULL') || '; ' ELSE '' END, json_object('id', c.id, 'association_id', c.association_id, 'date', c.date, 'amount', c.amount, 'type', c.type, 'category_id', c.category_id, 'description', c.description, 'payment_method', c.payment_method, 'reference_id', c.reference_id, 'user_id', c.user_id, 'event_id', c.event_id, 'activity_id', c.activity_id, 'receipt_path', c.receipt_path, 'created_at', c.created_at, 'updated_at', c.updated_at, 'created_by', c.created_by, 'category', c.category, 'membership_id', c.membership_id, 'inventory_item_id', c.inventory_item_id, 'is_verified', c.is_verified, 'verified_by', c.verified_by, 'verified_at', c.verified_at, 'is_renewal', c.is_renewal, 'renewal_year', c.renewal_year, 'quota_period', c.quota_period, 'commission_amount', c.commission_amount, 'net_amount', c.net_amount, 'project_id', c.project_id, 'fund_id', c.fund_id, 'cost_center', c.cost_center), 'V47' FROM transactions_v47 c WHERE NOT EXISTS (SELECT 1 FROM associations p WHERE p.id = c.association_id);
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source)
SELECT association_id, 'PARKED_ROW', table_name, row_id, id, reason, 'V47' FROM parked_rows WHERE table_name = 'transactions' AND source = 'V47';
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT id FROM associations WHERE id = c.association_id), 'DANGLING_REFERENCE', 'transactions', c.id, c.activity_id, 'activity_id -> activities', 'V47', 'OPEN', NULL
FROM transactions_v47 c WHERE NOT (NOT EXISTS (SELECT 1 FROM associations p WHERE p.id = c.association_id)) AND c.activity_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM activities p WHERE p.id = c.activity_id);
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT id FROM associations WHERE id = c.association_id), 'DANGLING_REFERENCE', 'transactions', c.id, c.event_id, 'event_id -> events', 'V47', 'OPEN', NULL
FROM transactions_v47 c WHERE NOT (NOT EXISTS (SELECT 1 FROM associations p WHERE p.id = c.association_id)) AND c.event_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM events p WHERE p.id = c.event_id);
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT id FROM associations WHERE id = c.association_id), 'DANGLING_REFERENCE', 'transactions', c.id, c.user_id, 'user_id -> users', 'V47', 'OPEN', NULL
FROM transactions_v47 c WHERE NOT (NOT EXISTS (SELECT 1 FROM associations p WHERE p.id = c.association_id)) AND c.user_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM users p WHERE p.id = c.user_id);
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT id FROM associations WHERE id = c.association_id), 'DANGLING_REFERENCE', 'transactions', c.id, c.category_id, 'category_id -> transaction_categories', 'V47', 'OPEN', NULL
FROM transactions_v47 c WHERE NOT (NOT EXISTS (SELECT 1 FROM associations p WHERE p.id = c.association_id)) AND c.category_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM transaction_categories p WHERE p.id = c.category_id);
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT id FROM associations WHERE id = c.association_id), 'DANGLING_REFERENCE', 'transactions', c.id, c.membership_id, 'membership_id -> user_associations', 'V47', 'OPEN', NULL
FROM transactions_v47 c WHERE NOT (NOT EXISTS (SELECT 1 FROM associations p WHERE p.id = c.association_id)) AND c.membership_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM user_associations p WHERE p.id = c.membership_id);
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT id FROM associations WHERE id = c.association_id), 'DANGLING_REFERENCE', 'transactions', c.id, c.inventory_item_id, 'inventory_item_id -> inventory_items', 'V47', 'OPEN', NULL
FROM transactions_v47 c WHERE NOT (NOT EXISTS (SELECT 1 FROM associations p WHERE p.id = c.association_id)) AND c.inventory_item_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM inventory_items p WHERE p.id = c.inventory_item_id);
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT id FROM associations WHERE id = c.association_id), 'DANGLING_REFERENCE', 'transactions', c.id, c.created_by, 'created_by -> users', 'V47', 'OPEN', NULL
FROM transactions_v47 c WHERE NOT (NOT EXISTS (SELECT 1 FROM associations p WHERE p.id = c.association_id)) AND c.created_by IS NOT NULL AND NOT EXISTS (SELECT 1 FROM users p WHERE p.id = c.created_by);
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT id FROM associations WHERE id = c.association_id), 'DANGLING_REFERENCE', 'transactions', c.id, c.verified_by, 'verified_by -> users', 'V47', 'OPEN', NULL
FROM transactions_v47 c WHERE NOT (NOT EXISTS (SELECT 1 FROM associations p WHERE p.id = c.association_id)) AND c.verified_by IS NOT NULL AND NOT EXISTS (SELECT 1 FROM users p WHERE p.id = c.verified_by);
INSERT INTO transactions (id, association_id, date, amount, type, category_id, description, payment_method, reference_id, user_id, event_id, activity_id, receipt_path, created_at, updated_at, created_by, category, membership_id, inventory_item_id, is_verified, verified_by, verified_at, is_renewal, renewal_year, quota_period, commission_amount, net_amount, project_id, fund_id, cost_center)
SELECT c.id, c.association_id, c.date, c.amount, c.type, CASE WHEN EXISTS (SELECT 1 FROM transaction_categories p WHERE p.id = c.category_id) THEN c.category_id END, c.description, c.payment_method, c.reference_id, CASE WHEN EXISTS (SELECT 1 FROM users p WHERE p.id = c.user_id) THEN c.user_id END, CASE WHEN EXISTS (SELECT 1 FROM events p WHERE p.id = c.event_id) THEN c.event_id END, CASE WHEN EXISTS (SELECT 1 FROM activities p WHERE p.id = c.activity_id) THEN c.activity_id END, c.receipt_path, c.created_at, c.updated_at, CASE WHEN EXISTS (SELECT 1 FROM users p WHERE p.id = c.created_by) THEN c.created_by END, c.category, CASE WHEN EXISTS (SELECT 1 FROM user_associations p WHERE p.id = c.membership_id) THEN c.membership_id END, CASE WHEN EXISTS (SELECT 1 FROM inventory_items p WHERE p.id = c.inventory_item_id) THEN c.inventory_item_id END, c.is_verified, CASE WHEN EXISTS (SELECT 1 FROM users p WHERE p.id = c.verified_by) THEN c.verified_by END, c.verified_at, c.is_renewal, c.renewal_year, c.quota_period, c.commission_amount, c.net_amount, c.project_id, c.fund_id, c.cost_center
FROM transactions_v47 c WHERE NOT (NOT EXISTS (SELECT 1 FROM associations p WHERE p.id = c.association_id));

-- cash_register_entries
CREATE TABLE cash_register_entries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    cash_register_id INTEGER NOT NULL,
    transaction_id INTEGER,
    amount DECIMAL(10, 2) NOT NULL,
    type TEXT NOT NULL, -- 'INCOME', 'EXPENSE'
    description TEXT NOT NULL,
    payment_method TEXT DEFAULT 'CASH',
    time DATETIME DEFAULT CURRENT_TIMESTAMP,
    receipt_number TEXT,
    created_by INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (cash_register_id) REFERENCES cash_registers(id) ON DELETE CASCADE,
    FOREIGN KEY (transaction_id) REFERENCES transactions(id) ON DELETE SET NULL,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
);
INSERT INTO parked_rows (association_id, table_name, row_id, reason, data, source)
SELECT (SELECT association_id FROM cash_registers WHERE id = c.cash_register_id), 'cash_register_entries', c.id, CASE WHEN NOT EXISTS (SELECT 1 FROM cash_registers p WHERE p.id = c.cash_register_id) THEN 'cash_register_id -> cash_registers ' || coalesce(c.cash_register_id, 'NULL') || '; ' ELSE '' END, json_object('id', c.id, 'cash_register_id', c.cash_register_id, 'transaction_id', c.transaction_id, 'amount', c.amount, 'type', c.type, 'description', c.description, 'payment_method', c.payment_method, 'time', c.time, 'receipt_number', c.receipt_number, 'created_by', c.created_by, 'created_at', c.created_at), 'V47' FROM cash_register_entries_v47 c WHERE NOT EXISTS (SELECT 1 FROM cash_registers p WHERE p.id = c.cash_register_id);
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source)
SELECT association_id, 'PARKED_ROW', table_name, row_id, id, reason, 'V47' FROM parked_rows WHERE table_name = 'cash_register_entries' AND source = 'V47';
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT association_id FROM cash_registers WHERE id = c.cash_register_id), 'DANGLING_REFERENCE', 'cash_register_entries', c.id, c.created_by, 'created_by -> users', 'V47', 'OPEN', NULL
FROM cash_register_entries_v47 c WHERE NOT (NOT EXISTS (SELECT 1 FROM cash_registers p WHERE p.id = c.cash_register_id)) AND c.created_by IS NOT NULL AND NOT EXISTS (SELECT 1 FROM users p WHERE p.id = c.created_by);
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT association_id FROM cash_registers WHERE id = c.cash_register_id), 'DANGLING_REFERENCE', 'cash_register_entries', c.id, c.transaction_id, 'transaction_id -> transactions', 'V47', 'OPEN', NULL
FROM cash_register_entries_v47 c WHERE NOT (NOT EXISTS (SELECT 1 FROM cash_registers p WHERE p.id = c.cash_register_id)) AND c.transaction_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM transactions p WHERE p.id = c.transaction_id);
INSERT INTO cash_register_entries (id, cash_register_id, transaction_id, amount, type, description, payment_method, time, receipt_number, created_by, created_at)
SELECT c.id, c.cash_register_id, CASE WHEN EXISTS (SELECT 1 FROM transactions p WHERE p.id = c.transaction_id) THEN c.transaction_id END, c.amount, c.type, c.description, c.payment_method, c.time, c.receipt_number, CASE WHEN EXISTS (SELECT 1 FROM users p WHERE p.id = c.created_by) THEN c.created_by END, c.created_at
FROM cash_register_entries_v47 c WHERE NOT (NOT EXISTS (SELECT 1 FROM cash_registers p WHERE p.id = c.cash_register_id));

-- event_participants
CREATE TABLE event_participants (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_id INTEGER NOT NULL,
    user_id INTEGER, -- Nullable for non-members
    guest_name TEXT, -- If user_id is null
    guest_email TEXT,
    registration_date DATETIME DEFAULT CURRENT_TIMESTAMP,
    status TEXT DEFAULT 'REGISTERED', -- 'REGISTERED', 'WAITLIST', 'CANCELLED'
    check_in_time DATETIME,
    payment_status TEXT DEFAULT 'PENDING',
    amount_paid DECIMAL(10, 2) DEFAULT 0.00,
    notes TEXT, invoice_id INTEGER, payment_method TEXT, payment_date DATE, coupon_id INTEGER REFERENCES coupons(id) ON DELETE SET NULL, coupon_code TEXT, original_amount DECIMAL(10, 2), discount_amount DECIMAL(10, 2) DEFAULT 0.00, amount_due DECIMAL(10, 2),
    FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE SET NULL
);
INSERT INTO parked_rows (association_id, table_name, row_id, reason, data, source)
SELECT (SELECT association_id FROM events WHERE id = c.event_id), 'event_participants', c.id, CASE WHEN NOT EXISTS (SELECT 1 FROM events p WHERE p.id = c.event_id) THEN 'event_id -> events ' || coalesce(c.event_id, 'NULL') || '; ' ELSE '' END, json_object('id', c.id, 'event_id', c.event_id, 'user_id', c.user_id, 'guest_name', c.guest_name, 'guest_email', c.guest_email, 'registration_date', c.registration_date, 'status', c.status, 'check_in_time', c.check_in_time, 'payment_status', c.payment_status, 'amount_paid', c.amount_paid, 'notes', c.notes, 'invoice_id', c.invoice_id, 'payment_method', c.payment_method, 'payment_date', c.payment_date, 'coupon_id', c.coupon_id, 'coupon_code', c.coupon_code, 'original_amount', c.original_amount, 'discount_amount', c.discount_amount, 'amount_due', c.amount_due), 'V47' FROM event_participants_v47 c WHERE NOT EXISTS (SELECT 1 FROM events p WHERE p.id = c.event_id);
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source)
SELECT association_id, 'PARKED_ROW', table_name, row_id, id, reason, 'V47' FROM parked_rows WHERE table_name = 'event_participants' AND source = 'V47';
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT association_id FROM events WHERE id = c.event_id), 'DANGLING_REFERENCE', 'event_participants', c.id, c.user_id, 'user_id -> users', 'V47', 'OPEN', NULL
FROM event_participants_v47 c WHERE NOT (NOT EXISTS (SELECT 1 FROM events p WHERE p.id = c.event_id)) AND c.user_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM users p WHERE p.id = c.user_id);
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT association_id FROM events WHERE id = c.event_id), 'DANGLING_REFERENCE', 'event_participants', c.id, c.coupon_id, 'coupon_id -> coupons', 'V47', 'OPEN', NULL
FROM event_participants_v47 c WHERE NOT (NOT EXISTS (SELECT 1 FROM events p WHERE p.id = c.event_id)) AND c.coupon_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM coupons p WHERE p.id = c.coupon_id);
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT association_id FROM events WHERE id = c.event_id), 'DANGLING_REFERENCE', 'event_participants', c.id, c.invoice_id, 'invoice_id -> invoices', 'V47', 'OPEN', NULL
FROM event_participants_v47 c WHERE NOT (NOT EXISTS (SELECT 1 FROM events p WHERE p.id = c.event_id)) AND c.invoice_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM invoices p WHERE p.id = c.invoice_id);
INSERT INTO event_participants (id, event_id, user_id, guest_name, guest_email, registration_date, status, check_in_time, payment_status, amount_paid, notes, invoice_id, payment_method, payment_date, coupon_id, coupon_code, original_amount, discount_amount, amount_due)
SELECT c.id, c.event_id, CASE WHEN EXISTS (SELECT 1 FROM users p WHERE p.id = c.user_id) THEN c.user_id END, c.guest_name, c.guest_email, c.registration_date, c.status, c.check_in_time, c.payment_status, c.amount_paid, c.notes, CASE WHEN EXISTS (SELECT 1 FROM invoices p WHERE p.id = c.invoice_id) THEN c.invoice_id END, c.payment_method, c.payment_date, CASE WHEN EXISTS (SELECT 1 FROM coupons p WHERE p.id = c.coupon_id) THEN c.coupon_id END, c.coupon_code, c.original_amount, c.discount_amount, c.amount_due
FROM event_participants_v47 c WHERE NOT (NOT EXISTS (SELECT 1 FROM events p WHERE p.id = c.event_id));

-- inventory_loans
CREATE TABLE "inventory_loans" (
 id INTEGER PRIMARY KEY AUTOINCREMENT, item_id INTEGER NOT NULL, member_id INTEGER,
 loan_date DATETIME NOT NULL, expected_return_date DATETIME, actual_return_date DATETIME,
 notes TEXT, status TEXT DEFAULT 'ACTIVE', condition_on_loan TEXT, condition_on_return TEXT,
 user_association_id INTEGER, created_at DATETIME DEFAULT CURRENT_TIMESTAMP, updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY(item_id) REFERENCES inventory_items(id) ON DELETE CASCADE,
 FOREIGN KEY(member_id) REFERENCES members(id) ON DELETE CASCADE,
    FOREIGN KEY (user_association_id) REFERENCES user_associations(id) ON DELETE SET NULL
);
INSERT INTO parked_rows (association_id, table_name, row_id, reason, data, source)
SELECT (SELECT association_id FROM inventory_items WHERE id = c.item_id), 'inventory_loans', c.id, CASE WHEN NOT EXISTS (SELECT 1 FROM inventory_items p WHERE p.id = c.item_id) THEN 'item_id -> inventory_items ' || coalesce(c.item_id, 'NULL') || '; ' ELSE '' END, json_object('id', c.id, 'item_id', c.item_id, 'member_id', c.member_id, 'loan_date', c.loan_date, 'expected_return_date', c.expected_return_date, 'actual_return_date', c.actual_return_date, 'notes', c.notes, 'status', c.status, 'condition_on_loan', c.condition_on_loan, 'condition_on_return', c.condition_on_return, 'user_association_id', c.user_association_id, 'created_at', c.created_at, 'updated_at', c.updated_at), 'V47' FROM inventory_loans_v47 c WHERE NOT EXISTS (SELECT 1 FROM inventory_items p WHERE p.id = c.item_id);
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source)
SELECT association_id, 'PARKED_ROW', table_name, row_id, id, reason, 'V47' FROM parked_rows WHERE table_name = 'inventory_loans' AND source = 'V47';
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT association_id FROM inventory_items WHERE id = c.item_id), 'DANGLING_REFERENCE', 'inventory_loans', c.id, c.member_id, 'member_id -> members', 'V47', 'OPEN', NULL
FROM inventory_loans_v47 c WHERE NOT (NOT EXISTS (SELECT 1 FROM inventory_items p WHERE p.id = c.item_id)) AND c.member_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM members p WHERE p.id = c.member_id);
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT association_id FROM inventory_items WHERE id = c.item_id), 'DANGLING_REFERENCE', 'inventory_loans', c.id, c.user_association_id, 'user_association_id -> user_associations', 'V47', 'OPEN', NULL
FROM inventory_loans_v47 c WHERE NOT (NOT EXISTS (SELECT 1 FROM inventory_items p WHERE p.id = c.item_id)) AND c.user_association_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM user_associations p WHERE p.id = c.user_association_id);
INSERT INTO inventory_loans (id, item_id, member_id, loan_date, expected_return_date, actual_return_date, notes, status, condition_on_loan, condition_on_return, user_association_id, created_at, updated_at)
SELECT c.id, c.item_id, CASE WHEN EXISTS (SELECT 1 FROM members p WHERE p.id = c.member_id) THEN c.member_id END, c.loan_date, c.expected_return_date, c.actual_return_date, c.notes, c.status, c.condition_on_loan, c.condition_on_return, CASE WHEN EXISTS (SELECT 1 FROM user_associations p WHERE p.id = c.user_association_id) THEN c.user_association_id END, c.created_at, c.updated_at
FROM inventory_loans_v47 c WHERE NOT (NOT EXISTS (SELECT 1 FROM inventory_items p WHERE p.id = c.item_id));

-- journal_entries
CREATE TABLE journal_entries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    association_id INTEGER NOT NULL,
    date DATE NOT NULL,
    description TEXT NOT NULL,
    reference_id TEXT,
    transaction_id INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (association_id) REFERENCES associations(id) ON DELETE CASCADE,
    FOREIGN KEY (transaction_id) REFERENCES transactions(id) ON DELETE SET NULL
);
INSERT INTO parked_rows (association_id, table_name, row_id, reason, data, source)
SELECT (SELECT id FROM associations WHERE id = c.association_id), 'journal_entries', c.id, CASE WHEN NOT EXISTS (SELECT 1 FROM associations p WHERE p.id = c.association_id) THEN 'association_id -> associations ' || coalesce(c.association_id, 'NULL') || '; ' ELSE '' END, json_object('id', c.id, 'association_id', c.association_id, 'date', c.date, 'description', c.description, 'reference_id', c.reference_id, 'transaction_id', c.transaction_id, 'created_at', c.created_at, 'updated_at', c.updated_at), 'V47' FROM journal_entries_v47 c WHERE NOT EXISTS (SELECT 1 FROM associations p WHERE p.id = c.association_id);
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source)
SELECT association_id, 'PARKED_ROW', table_name, row_id, id, reason, 'V47' FROM parked_rows WHERE table_name = 'journal_entries' AND source = 'V47';
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT id FROM associations WHERE id = c.association_id), 'DANGLING_REFERENCE', 'journal_entries', c.id, c.transaction_id, 'transaction_id -> transactions', 'V47', 'OPEN', NULL
FROM journal_entries_v47 c WHERE NOT (NOT EXISTS (SELECT 1 FROM associations p WHERE p.id = c.association_id)) AND c.transaction_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM transactions p WHERE p.id = c.transaction_id);
INSERT INTO journal_entries (id, association_id, date, description, reference_id, transaction_id, created_at, updated_at)
SELECT c.id, c.association_id, c.date, c.description, c.reference_id, CASE WHEN EXISTS (SELECT 1 FROM transactions p WHERE p.id = c.transaction_id) THEN c.transaction_id END, c.created_at, c.updated_at
FROM journal_entries_v47 c WHERE NOT (NOT EXISTS (SELECT 1 FROM associations p WHERE p.id = c.association_id));

-- journal_entry_lines
CREATE TABLE journal_entry_lines (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    journal_entry_id INTEGER NOT NULL,
    account_id INTEGER NOT NULL,
    debit DECIMAL(19,2) NOT NULL DEFAULT 0.00,
    credit DECIMAL(19,2) NOT NULL DEFAULT 0.00,
    description TEXT,
    FOREIGN KEY (journal_entry_id) REFERENCES journal_entries(id),
    FOREIGN KEY (account_id) REFERENCES accounts(id)
);
INSERT INTO parked_rows (association_id, table_name, row_id, reason, data, source)
SELECT (SELECT association_id FROM journal_entries WHERE id = c.journal_entry_id), 'journal_entry_lines', c.id, CASE WHEN NOT EXISTS (SELECT 1 FROM accounts p WHERE p.id = c.account_id) THEN 'account_id -> accounts ' || coalesce(c.account_id, 'NULL') || '; ' ELSE '' END || CASE WHEN NOT EXISTS (SELECT 1 FROM journal_entries p WHERE p.id = c.journal_entry_id) THEN 'journal_entry_id -> journal_entries ' || coalesce(c.journal_entry_id, 'NULL') || '; ' ELSE '' END, json_object('id', c.id, 'journal_entry_id', c.journal_entry_id, 'account_id', c.account_id, 'debit', c.debit, 'credit', c.credit, 'description', c.description), 'V47' FROM journal_entry_lines_v47 c WHERE NOT EXISTS (SELECT 1 FROM accounts p WHERE p.id = c.account_id) OR NOT EXISTS (SELECT 1 FROM journal_entries p WHERE p.id = c.journal_entry_id);
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source)
SELECT association_id, 'PARKED_ROW', table_name, row_id, id, reason, 'V47' FROM parked_rows WHERE table_name = 'journal_entry_lines' AND source = 'V47';
INSERT INTO journal_entry_lines (id, journal_entry_id, account_id, debit, credit, description)
SELECT c.id, c.journal_entry_id, c.account_id, c.debit, c.credit, c.description
FROM journal_entry_lines_v47 c WHERE NOT (NOT EXISTS (SELECT 1 FROM accounts p WHERE p.id = c.account_id) OR NOT EXISTS (SELECT 1 FROM journal_entries p WHERE p.id = c.journal_entry_id));

-- notifications
CREATE TABLE "notifications" (
 id INTEGER PRIMARY KEY AUTOINCREMENT, association_id INTEGER, user_id INTEGER,
 title TEXT NOT NULL, message TEXT NOT NULL, message_key TEXT, message_params TEXT,
 type TEXT NOT NULL, is_read BOOLEAN DEFAULT 0, related_entity_type TEXT, related_entity_id INTEGER,
 created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (association_id) REFERENCES associations(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT id FROM associations WHERE id = c.association_id), 'DANGLING_REFERENCE', 'notifications', c.id, c.association_id, 'association_id -> associations', 'V47', 'RESOLVED', 'CLEARED'
FROM notifications_v47 c WHERE NOT (0) AND c.association_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM associations p WHERE p.id = c.association_id);
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT id FROM associations WHERE id = c.association_id), 'DANGLING_REFERENCE', 'notifications', c.id, c.user_id, 'user_id -> users', 'V47', 'RESOLVED', 'CLEARED'
FROM notifications_v47 c WHERE NOT (0) AND c.user_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM users p WHERE p.id = c.user_id);
INSERT INTO notifications (id, association_id, user_id, title, message, message_key, message_params, type, is_read, related_entity_type, related_entity_id, created_at)
SELECT c.id, CASE WHEN EXISTS (SELECT 1 FROM associations p WHERE p.id = c.association_id) THEN c.association_id END, CASE WHEN EXISTS (SELECT 1 FROM users p WHERE p.id = c.user_id) THEN c.user_id END, c.title, c.message, c.message_key, c.message_params, c.type, c.is_read, c.related_entity_type, c.related_entity_id, c.created_at
FROM notifications_v47 c WHERE NOT (0);

-- payment_methods
CREATE TABLE payment_methods (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    association_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    type TEXT NOT NULL,
    is_active BOOLEAN DEFAULT 1,
    has_commission BOOLEAN DEFAULT 0,
    fixed_commission DECIMAL(19,2) DEFAULT 0.00,
    percentage_commission DECIMAL(19,2) DEFAULT 0.00,
    configuration TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (association_id) REFERENCES associations(id) ON DELETE CASCADE
);
INSERT INTO parked_rows (association_id, table_name, row_id, reason, data, source)
SELECT (SELECT id FROM associations WHERE id = c.association_id), 'payment_methods', c.id, CASE WHEN NOT EXISTS (SELECT 1 FROM associations p WHERE p.id = c.association_id) THEN 'association_id -> associations ' || coalesce(c.association_id, 'NULL') || '; ' ELSE '' END, json_object('id', c.id, 'association_id', c.association_id, 'name', c.name, 'type', c.type, 'is_active', c.is_active, 'has_commission', c.has_commission, 'fixed_commission', c.fixed_commission, 'percentage_commission', c.percentage_commission, 'configuration', c.configuration, 'created_at', c.created_at, 'updated_at', c.updated_at), 'V47' FROM payment_methods_v47 c WHERE NOT EXISTS (SELECT 1 FROM associations p WHERE p.id = c.association_id);
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source)
SELECT association_id, 'PARKED_ROW', table_name, row_id, id, reason, 'V47' FROM parked_rows WHERE table_name = 'payment_methods' AND source = 'V47';
INSERT INTO payment_methods (id, association_id, name, type, is_active, has_commission, fixed_commission, percentage_commission, configuration, created_at, updated_at)
SELECT c.id, c.association_id, c.name, c.type, c.is_active, c.has_commission, c.fixed_commission, c.percentage_commission, c.configuration, c.created_at, c.updated_at
FROM payment_methods_v47 c WHERE NOT (NOT EXISTS (SELECT 1 FROM associations p WHERE p.id = c.association_id));

-- payments
CREATE TABLE payments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    invoice_id INTEGER,
    transaction_id INTEGER,
    amount DECIMAL(10, 2) NOT NULL,
    date DATE NOT NULL,
    method TEXT,
    notes TEXT,
    FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE,
    FOREIGN KEY (transaction_id) REFERENCES transactions(id) ON DELETE SET NULL
);
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT association_id FROM invoices WHERE id = c.invoice_id), 'DANGLING_REFERENCE', 'payments', c.id, c.transaction_id, 'transaction_id -> transactions', 'V47', 'OPEN', NULL
FROM payments_v47 c WHERE NOT (0) AND c.transaction_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM transactions p WHERE p.id = c.transaction_id);
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT association_id FROM invoices WHERE id = c.invoice_id), 'DANGLING_REFERENCE', 'payments', c.id, c.invoice_id, 'invoice_id -> invoices', 'V47', 'OPEN', NULL
FROM payments_v47 c WHERE NOT (0) AND c.invoice_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM invoices p WHERE p.id = c.invoice_id);
INSERT INTO payments (id, invoice_id, transaction_id, amount, date, method, notes)
SELECT c.id, CASE WHEN EXISTS (SELECT 1 FROM invoices p WHERE p.id = c.invoice_id) THEN c.invoice_id END, CASE WHEN EXISTS (SELECT 1 FROM transactions p WHERE p.id = c.transaction_id) THEN c.transaction_id END, c.amount, c.date, c.method, c.notes
FROM payments_v47 c WHERE NOT (0);

-- volunteer_expenses
CREATE TABLE volunteer_expenses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    volunteer_id INTEGER NOT NULL,
    shift_id INTEGER,
    expense_date DATE NOT NULL,
    description TEXT NOT NULL,
    amount DECIMAL(19,2) NOT NULL,
    receipt_path TEXT,
    status TEXT NOT NULL DEFAULT 'PENDING',
    transaction_id INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (volunteer_id) REFERENCES volunteers(id) ON DELETE CASCADE,
    FOREIGN KEY (shift_id) REFERENCES volunteer_shifts(id) ON DELETE SET NULL,
    FOREIGN KEY (transaction_id) REFERENCES transactions(id) ON DELETE SET NULL
);
INSERT INTO parked_rows (association_id, table_name, row_id, reason, data, source)
SELECT (SELECT association_id FROM volunteers WHERE id = c.volunteer_id), 'volunteer_expenses', c.id, CASE WHEN NOT EXISTS (SELECT 1 FROM volunteers p WHERE p.id = c.volunteer_id) THEN 'volunteer_id -> volunteers ' || coalesce(c.volunteer_id, 'NULL') || '; ' ELSE '' END, json_object('id', c.id, 'volunteer_id', c.volunteer_id, 'shift_id', c.shift_id, 'expense_date', c.expense_date, 'description', c.description, 'amount', c.amount, 'receipt_path', c.receipt_path, 'status', c.status, 'transaction_id', c.transaction_id, 'created_at', c.created_at, 'updated_at', c.updated_at), 'V47' FROM volunteer_expenses_v47 c WHERE NOT EXISTS (SELECT 1 FROM volunteers p WHERE p.id = c.volunteer_id);
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source)
SELECT association_id, 'PARKED_ROW', table_name, row_id, id, reason, 'V47' FROM parked_rows WHERE table_name = 'volunteer_expenses' AND source = 'V47';
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT association_id FROM volunteers WHERE id = c.volunteer_id), 'DANGLING_REFERENCE', 'volunteer_expenses', c.id, c.shift_id, 'shift_id -> volunteer_shifts', 'V47', 'OPEN', NULL
FROM volunteer_expenses_v47 c WHERE NOT (NOT EXISTS (SELECT 1 FROM volunteers p WHERE p.id = c.volunteer_id)) AND c.shift_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM volunteer_shifts p WHERE p.id = c.shift_id);
INSERT INTO data_review_items (association_id, kind, entity_type, entity_id, related_id, details, source, status, resolution)
SELECT (SELECT association_id FROM volunteers WHERE id = c.volunteer_id), 'DANGLING_REFERENCE', 'volunteer_expenses', c.id, c.transaction_id, 'transaction_id -> transactions', 'V47', 'OPEN', NULL
FROM volunteer_expenses_v47 c WHERE NOT (NOT EXISTS (SELECT 1 FROM volunteers p WHERE p.id = c.volunteer_id)) AND c.transaction_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM transactions p WHERE p.id = c.transaction_id);
INSERT INTO volunteer_expenses (id, volunteer_id, shift_id, expense_date, description, amount, receipt_path, status, transaction_id, created_at, updated_at)
SELECT c.id, c.volunteer_id, CASE WHEN EXISTS (SELECT 1 FROM volunteer_shifts p WHERE p.id = c.shift_id) THEN c.shift_id END, c.expense_date, c.description, c.amount, c.receipt_path, c.status, CASE WHEN EXISTS (SELECT 1 FROM transactions p WHERE p.id = c.transaction_id) THEN c.transaction_id END, c.created_at, c.updated_at
FROM volunteer_expenses_v47 c WHERE NOT (NOT EXISTS (SELECT 1 FROM volunteers p WHERE p.id = c.volunteer_id));

-- 6. Indexes and triggers as they were, plus one index per new key.
CREATE INDEX idx_accounts_association ON accounts(association_id);
CREATE INDEX idx_activity_instructors_user ON activity_instructors(user_id);
CREATE INDEX idx_activity_instructors_activity ON activity_instructors(activity_id);
CREATE INDEX idx_activity_participants_user ON activity_participants(user_id);
CREATE INDEX idx_activity_participants_coupon ON activity_participants(coupon_id);
CREATE INDEX idx_assemblies_association ON assemblies(association_id);
CREATE INDEX idx_assembly_motions_assembly ON assembly_motions(assembly_id);
CREATE INDEX idx_assembly_participants_proxy_member ON assembly_participants(proxy_member_id);
CREATE INDEX idx_assembly_participants_member ON assembly_participants(member_id);
CREATE INDEX idx_assembly_participants_assembly ON assembly_participants(assembly_id);
CREATE INDEX idx_cash_register_entries_created_by ON cash_register_entries(created_by);
CREATE INDEX idx_cash_register_entries_transaction ON cash_register_entries(transaction_id);
CREATE INDEX idx_cash_register_entries_cash_register ON cash_register_entries(cash_register_id);
CREATE INDEX idx_event_participants_user ON event_participants(user_id);
CREATE INDEX idx_event_participants_event ON event_participants(event_id);
CREATE INDEX idx_event_participants_coupon ON event_participants(coupon_id);
CREATE INDEX idx_inventory_items_association ON inventory_items(association_id);
CREATE INDEX idx_inventory_loans_member ON inventory_loans(member_id);
CREATE INDEX idx_inventory_loans_item ON inventory_loans(item_id);
CREATE INDEX idx_invoices_user ON invoices(user_id);
CREATE INDEX idx_invoices_user_association ON invoices(user_association_id);
CREATE INDEX idx_journal_entries_association ON journal_entries(association_id);
CREATE INDEX idx_journal_entry_lines_account ON journal_entry_lines(account_id);
CREATE INDEX idx_journal_entry_lines_journal_entry ON journal_entry_lines(journal_entry_id);
CREATE INDEX idx_notifications_association ON notifications(association_id, is_read);
CREATE INDEX idx_payment_methods_association ON payment_methods(association_id);
CREATE INDEX idx_payments_transaction ON payments(transaction_id);
CREATE INDEX idx_payments_invoice ON payments(invoice_id);
CREATE INDEX idx_transactions_association ON transactions(association_id, date);
CREATE INDEX idx_transactions_activity ON transactions(activity_id);
CREATE INDEX idx_transactions_event ON transactions(event_id);
CREATE INDEX idx_transactions_user ON transactions(user_id);
CREATE INDEX idx_transactions_category ON transactions(category_id);
CREATE INDEX idx_inventory_items_assigned_to ON inventory_items(assigned_to);
CREATE INDEX idx_accounts_parent_account_id ON accounts(parent_account_id);
CREATE INDEX idx_journal_entries_transaction_id ON journal_entries(transaction_id);
CREATE INDEX idx_activity_schedules_activity_id ON activity_schedules(activity_id);
CREATE INDEX idx_volunteer_expenses_volunteer_id ON volunteer_expenses(volunteer_id);
CREATE INDEX idx_volunteer_expenses_shift_id ON volunteer_expenses(shift_id);
CREATE INDEX idx_volunteer_expenses_transaction_id ON volunteer_expenses(transaction_id);
CREATE INDEX idx_assembly_documents_assembly_id ON assembly_documents(assembly_id);
CREATE INDEX idx_assembly_votes_assembly_id ON assembly_votes(assembly_id);
CREATE INDEX idx_assembly_votes_motion_id ON assembly_votes(motion_id);
CREATE INDEX idx_assembly_votes_user_association_id ON assembly_votes(user_association_id);
CREATE INDEX idx_assembly_participants_user_association_id ON assembly_participants(user_association_id);
CREATE INDEX idx_assembly_participants_proxy_receiver_id ON assembly_participants(proxy_receiver_id);
CREATE INDEX idx_inventory_loans_user_association_id ON inventory_loans(user_association_id);
CREATE INDEX idx_activity_instructors_user_association_id ON activity_instructors(user_association_id);
CREATE INDEX idx_invoices_event_id ON invoices(event_id);
CREATE INDEX idx_invoices_activity_id ON invoices(activity_id);
CREATE INDEX idx_activity_participants_invoice_id ON activity_participants(invoice_id);
CREATE INDEX idx_event_participants_invoice_id ON event_participants(invoice_id);
CREATE INDEX idx_transactions_membership_id ON transactions(membership_id);
CREATE INDEX idx_transactions_inventory_item_id ON transactions(inventory_item_id);
CREATE INDEX idx_transactions_created_by ON transactions(created_by);
CREATE INDEX idx_transactions_verified_by ON transactions(verified_by);
CREATE INDEX idx_notifications_user_id ON notifications(user_id);

-- 7. Sequences as they were (ids are never reused), copies removed.
DELETE FROM sqlite_sequence WHERE name IN (SELECT name FROM v47_seq);
INSERT INTO sqlite_sequence (name, seq) SELECT name, seq FROM v47_seq;
DROP TABLE v47_seq;
DROP TABLE accounts_v47;
DROP TABLE activity_instructors_v47;
DROP TABLE activity_participants_v47;
DROP TABLE activity_schedules_v47;
DROP TABLE assemblies_v47;
DROP TABLE assembly_documents_v47;
DROP TABLE assembly_motions_v47;
DROP TABLE assembly_participants_v47;
DROP TABLE assembly_votes_v47;
DROP TABLE cash_register_entries_v47;
DROP TABLE event_participants_v47;
DROP TABLE inventory_items_v47;
DROP TABLE inventory_loans_v47;
DROP TABLE invoices_v47;
DROP TABLE journal_entries_v47;
DROP TABLE journal_entry_lines_v47;
DROP TABLE notifications_v47;
DROP TABLE payment_methods_v47;
DROP TABLE payments_v47;
DROP TABLE transactions_v47;
DROP TABLE volunteer_expenses_v47;
