-- The same change as SQLite V56 (AI assistants: personal tokens and what each association allows).
CREATE TABLE personal_access_tokens (
    id bigint NOT NULL AUTO_INCREMENT,
    account_id bigint NOT NULL,
    name varchar(80) NOT NULL,
    token_hash varchar(64) NOT NULL,
    token_hint varchar(8) NOT NULL,
    scopes varchar(300) NOT NULL,
    created_at datetime(6) NOT NULL,
    expires_at datetime(6) NOT NULL,
    last_used_at datetime(6) NULL,
    revoked_at datetime(6) NULL,
    PRIMARY KEY (id),
    CONSTRAINT ux_personal_access_tokens_hash UNIQUE (token_hash),
    CONSTRAINT fk_personal_access_tokens_account FOREIGN KEY (account_id) REFERENCES app_accounts(id) ON DELETE CASCADE
);
CREATE INDEX idx_personal_access_tokens_account ON personal_access_tokens(account_id);
CREATE TABLE association_assistant_settings (
    association_id bigint NOT NULL,
    enabled bit(1) NOT NULL DEFAULT b'0',
    people_allowed bit(1) NOT NULL DEFAULT b'0',
    updated_by bigint NULL,
    updated_at datetime(6) NOT NULL,
    PRIMARY KEY (association_id),
    CONSTRAINT fk_association_assistant_settings FOREIGN KEY (association_id) REFERENCES associations(id) ON DELETE CASCADE
);
