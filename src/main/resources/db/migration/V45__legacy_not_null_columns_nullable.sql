-- B-18 / BACKEND_SCHEMA S-09: legacy NOT NULL columns that the entities do not
-- map made every JPA insert fail (activity_instructors.user_id; invoices.date,
-- recipient_name, total_amount). SQLite cannot drop NOT NULL in place, so the
-- two tables are rebuilt with those columns nullable. No column is removed and
-- rows, ids and AUTOINCREMENT high-water marks are kept.
--
-- payments references invoices: with foreign_keys=ON, DROP TABLE invoices
-- would apply payments' ON DELETE action. payments is parked in a copy without
-- foreign keys, dropped first and rebuilt afterwards, as in V41.
CREATE TABLE v45_seq AS SELECT name, seq FROM sqlite_sequence
    WHERE name IN ('activity_instructors', 'invoices', 'payments');
CREATE TABLE payments_v45_copy AS SELECT * FROM payments;
DROP TABLE payments;

CREATE TABLE activity_instructors_next (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    activity_id INTEGER NOT NULL,
    user_id INTEGER,
    role TEXT DEFAULT 'INSTRUCTOR',
    notes TEXT, certifications TEXT, compensation DECIMAL(10,2), compensation_type TEXT, user_association_id INTEGER, first_name TEXT, last_name TEXT, email TEXT, phone TEXT, specialization TEXT, is_active BOOLEAN DEFAULT 1, created_at DATETIME DEFAULT CURRENT_TIMESTAMP, updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (activity_id) REFERENCES activities(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
INSERT INTO activity_instructors_next (id, activity_id, user_id, role, notes, certifications, compensation, compensation_type, user_association_id, first_name, last_name, email, phone, specialization, is_active, created_at, updated_at)
SELECT id, activity_id, user_id, role, notes, certifications, compensation, compensation_type, user_association_id, first_name, last_name, email, phone, specialization, is_active, created_at, updated_at FROM activity_instructors;
DROP TABLE activity_instructors;
ALTER TABLE activity_instructors_next RENAME TO activity_instructors;
CREATE INDEX idx_activity_instructors_user ON activity_instructors(user_id);
CREATE INDEX idx_activity_instructors_activity ON activity_instructors(activity_id);
CREATE TABLE invoices_next (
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
    UNIQUE(association_id, number)
);
INSERT INTO invoices_next (id, association_id, number, date, due_date, recipient_name, recipient_tax_code, recipient_address, recipient_email, user_id, total_amount, status, notes, pdf_path, created_at, updated_at, user_association_id, type, event_id, activity_id, description, amount, issue_date, is_paid, payment_date, file_path, is_cancelled, cancellation_reason)
SELECT id, association_id, number, date, due_date, recipient_name, recipient_tax_code, recipient_address, recipient_email, user_id, total_amount, status, notes, pdf_path, created_at, updated_at, user_association_id, type, event_id, activity_id, description, amount, issue_date, is_paid, payment_date, file_path, is_cancelled, cancellation_reason FROM invoices;
DROP TABLE invoices;
ALTER TABLE invoices_next RENAME TO invoices;
CREATE INDEX idx_invoices_user ON invoices(user_id);
CREATE INDEX idx_invoices_user_association ON invoices(user_association_id);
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
INSERT INTO payments (id, invoice_id, transaction_id, amount, date, method, notes)
SELECT id, invoice_id, transaction_id, amount, date, method, notes FROM payments_v45_copy;
DROP TABLE payments_v45_copy;
CREATE INDEX idx_payments_transaction ON payments(transaction_id);
CREATE INDEX idx_payments_invoice ON payments(invoice_id);
DELETE FROM sqlite_sequence WHERE name IN (SELECT name FROM v45_seq);
INSERT INTO sqlite_sequence (name, seq) SELECT name, seq FROM v45_seq;
DROP TABLE v45_seq;
