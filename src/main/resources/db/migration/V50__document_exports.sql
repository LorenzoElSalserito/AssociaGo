-- B-53 (TRD-PDF-002, PDF-005, PDF-006): register of the documents the app produces.
-- One row per exported file: what it is, for which association, its name, size and SHA-256,
-- so a file shown later can be recognised by its fingerprint. Rows are never changed after export.
-- generated_at is UTC.
CREATE TABLE document_exports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    association_id INTEGER NOT NULL,
    document_type VARCHAR(40) NOT NULL,
    subject VARCHAR(200),
    file_name VARCHAR(255),
    format VARCHAR(10) NOT NULL,
    locale VARCHAR(10),
    sha256 VARCHAR(64),
    size_bytes INTEGER,
    generated_at TIMESTAMP NOT NULL,
    FOREIGN KEY (association_id) REFERENCES associations(id) ON DELETE CASCADE
);
CREATE INDEX idx_document_exports_association ON document_exports(association_id, generated_at);
CREATE INDEX idx_document_exports_sha256 ON document_exports(sha256);
