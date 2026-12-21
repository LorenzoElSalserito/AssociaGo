-- cash_registers.opened_by is NOT NULL but its FK said ON DELETE SET NULL:
-- deleting the user who opened a register failed with a NOT NULL error.
-- Align with MariaDB (V1: fk_cash_registers_opened_by ... ON DELETE RESTRICT):
-- whoever opened a register stays known; people are anonymised, not deleted.
--
-- SQLite cannot change a foreign key in place, so the table is rebuilt.
-- With foreign_keys=ON, DROP TABLE cash_registers would cascade-delete every
-- cash_register_entries row. The child table is therefore parked in a copy
-- without foreign keys, dropped first, and rebuilt afterwards with the same
-- rows and ids. AUTOINCREMENT high-water marks are preserved so deleted ids
-- are never reused.

CREATE TABLE cash_register_entries_v41_copy AS SELECT * FROM cash_register_entries;
CREATE TABLE cash_registers_v41_seq AS
    SELECT name, seq FROM sqlite_sequence WHERE name IN ('cash_registers', 'cash_register_entries');

DROP TABLE cash_register_entries;

CREATE TABLE cash_registers_next (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    association_id INTEGER NOT NULL,
    date DATE NOT NULL,
    opened_by INTEGER NOT NULL,
    closed_by INTEGER,
    opening_balance DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    closing_balance DECIMAL(10, 2),
    total_income DECIMAL(10, 2) DEFAULT 0.00,
    total_expense DECIMAL(10, 2) DEFAULT 0.00,
    status TEXT DEFAULT 'OPEN', -- 'OPEN', 'CLOSED', 'RECONCILED'
    opened_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    closed_at DATETIME,
    notes TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (association_id) REFERENCES associations(id) ON DELETE CASCADE,
    FOREIGN KEY (opened_by) REFERENCES users(id) ON DELETE RESTRICT,
    FOREIGN KEY (closed_by) REFERENCES users(id) ON DELETE SET NULL,
    UNIQUE(association_id, date)
);
INSERT INTO cash_registers_next (id, association_id, date, opened_by, closed_by, opening_balance, closing_balance,
                                 total_income, total_expense, status, opened_at, closed_at, notes, created_at, updated_at)
SELECT id, association_id, date, opened_by, closed_by, opening_balance, closing_balance,
       total_income, total_expense, status, opened_at, closed_at, notes, created_at, updated_at
FROM cash_registers;
DROP TABLE cash_registers;
ALTER TABLE cash_registers_next RENAME TO cash_registers;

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
INSERT INTO cash_register_entries (id, cash_register_id, transaction_id, amount, type, description, payment_method,
                                   time, receipt_number, created_by, created_at)
SELECT id, cash_register_id, transaction_id, amount, type, description, payment_method,
       time, receipt_number, created_by, created_at
FROM cash_register_entries_v41_copy;
DROP TABLE cash_register_entries_v41_copy;

-- New tables start their sequence at the highest copied id; restore the
-- previous high-water mark when it was higher (rows deleted at the top).
INSERT INTO sqlite_sequence (name, seq)
    SELECT s.name, s.seq FROM cash_registers_v41_seq s
    WHERE NOT EXISTS (SELECT 1 FROM sqlite_sequence q WHERE q.name = s.name);
UPDATE sqlite_sequence
    SET seq = MAX(seq, (SELECT s.seq FROM cash_registers_v41_seq s WHERE s.name = sqlite_sequence.name))
    WHERE name IN (SELECT name FROM cash_registers_v41_seq);
DROP TABLE cash_registers_v41_seq;
