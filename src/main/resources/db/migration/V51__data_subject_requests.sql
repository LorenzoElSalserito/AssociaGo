-- B-57 (TRD-CMP-008): register of the requests people make about their personal data (GDPR arts. 15-22):
-- who asked, what, when it arrived, the reply deadline (one month, extendable by two with a reason) and
-- how it ended. Kept as evidence: rows are closed, never deleted from the app. user_id links a person
-- of the registry when the request comes from one; the name stays even if that person is removed.
CREATE TABLE data_subject_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    association_id INTEGER NOT NULL,
    user_id INTEGER,
    subject_name VARCHAR(200) NOT NULL,
    request_type VARCHAR(20) NOT NULL,
    details TEXT,
    received_on DATE NOT NULL,
    due_on DATE NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'OPEN',
    extension_reason TEXT,
    closed_on DATE,
    outcome TEXT,
    created_at TIMESTAMP NOT NULL,
    updated_at TIMESTAMP,
    FOREIGN KEY (association_id) REFERENCES associations(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);
CREATE INDEX idx_data_subject_requests_association ON data_subject_requests(association_id, status, due_on);
CREATE INDEX idx_data_subject_requests_user ON data_subject_requests(user_id);
