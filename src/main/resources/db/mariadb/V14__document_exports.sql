-- B-53: the same table as SQLite V50 (register of exported documents, generated_at in UTC).
CREATE TABLE document_exports (
    id bigint NOT NULL AUTO_INCREMENT,
    association_id bigint NOT NULL,
    document_type varchar(40) NOT NULL,
    subject varchar(200) NULL,
    file_name varchar(255) NULL,
    format varchar(10) NOT NULL,
    locale varchar(10) NULL,
    sha256 varchar(64) NULL,
    size_bytes bigint NULL,
    generated_at datetime(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_document_exports_association FOREIGN KEY (association_id) REFERENCES associations(id) ON DELETE CASCADE
);
CREATE INDEX idx_document_exports_association ON document_exports(association_id, generated_at);
CREATE INDEX idx_document_exports_sha256 ON document_exports(sha256);
