-- B-57: the same table as SQLite V51 (register of requests about personal data; created_at in UTC).
CREATE TABLE data_subject_requests (
    id bigint NOT NULL AUTO_INCREMENT,
    association_id bigint NOT NULL,
    user_id bigint NULL,
    subject_name varchar(200) NOT NULL,
    request_type varchar(20) NOT NULL,
    details text NULL,
    received_on date NOT NULL,
    due_on date NOT NULL,
    status varchar(20) NOT NULL DEFAULT 'OPEN',
    extension_reason text NULL,
    closed_on date NULL,
    outcome text NULL,
    created_at datetime(6) NOT NULL,
    updated_at datetime(6) NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_data_subject_requests_association FOREIGN KEY (association_id) REFERENCES associations(id) ON DELETE CASCADE,
    CONSTRAINT fk_data_subject_requests_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);
CREATE INDEX idx_data_subject_requests_association ON data_subject_requests(association_id, status, due_on);
CREATE INDEX idx_data_subject_requests_user ON data_subject_requests(user_id);
