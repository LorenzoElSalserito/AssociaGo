-- B-15: the same change as SQLite V53 (named accounts, remember-me tokens, actor in the audit log).
CREATE TABLE app_accounts (
    id bigint NOT NULL AUTO_INCREMENT,
    association_id bigint NOT NULL,
    username varchar(64) NOT NULL,
    display_name varchar(200) NOT NULL,
    password_hash varchar(100) NOT NULL,
    role varchar(20) NOT NULL,
    active bit(1) NOT NULL DEFAULT b'1',
    must_change_password bit(1) NOT NULL DEFAULT b'0',
    last_login_at datetime(6) NULL,
    created_at datetime(6) NOT NULL,
    updated_at datetime(6) NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_app_accounts_association FOREIGN KEY (association_id) REFERENCES associations(id) ON DELETE CASCADE,
    CONSTRAINT ux_app_accounts_username UNIQUE (association_id, username)
);
CREATE TABLE account_remember_tokens (
    id bigint NOT NULL AUTO_INCREMENT,
    account_id bigint NOT NULL,
    token_hash varchar(64) NOT NULL,
    created_at datetime(6) NOT NULL,
    expires_at datetime(6) NOT NULL,
    last_used_at datetime(6) NULL,
    PRIMARY KEY (id),
    CONSTRAINT ux_account_remember_tokens_hash UNIQUE (token_hash),
    CONSTRAINT fk_account_remember_tokens_account FOREIGN KEY (account_id) REFERENCES app_accounts(id) ON DELETE CASCADE
);
CREATE INDEX idx_account_remember_tokens_account ON account_remember_tokens(account_id);
ALTER TABLE audit_log ADD COLUMN actor_account_id bigint NULL;
ALTER TABLE audit_log ADD COLUMN actor_name varchar(200) NULL;
