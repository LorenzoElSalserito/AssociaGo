-- B-15 (TRD-SEC-004…009): named accounts with a role, one set per association. They replace the single
-- password of the association: an association without accounts (data from earlier versions) is opened
-- once more with its old password, only to create its first administrator. Accounts are never deleted,
-- only deactivated, so the audit log can always name who did what.
CREATE TABLE app_accounts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    association_id INTEGER NOT NULL,
    username VARCHAR(64) NOT NULL,
    display_name VARCHAR(200) NOT NULL,
    password_hash VARCHAR(100) NOT NULL,
    role VARCHAR(20) NOT NULL,
    active BOOLEAN NOT NULL DEFAULT 1,
    must_change_password BOOLEAN NOT NULL DEFAULT 0,
    last_login_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL,
    updated_at TIMESTAMP,
    FOREIGN KEY (association_id) REFERENCES associations(id) ON DELETE CASCADE,
    UNIQUE (association_id, username)
);
-- "Keep me signed in": only the SHA-256 of the token is stored; it expires and is revoked at logout.
CREATE TABLE account_remember_tokens (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    account_id INTEGER NOT NULL,
    token_hash VARCHAR(64) NOT NULL UNIQUE,
    created_at TIMESTAMP NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    last_used_at TIMESTAMP,
    FOREIGN KEY (account_id) REFERENCES app_accounts(id) ON DELETE CASCADE
);
CREATE INDEX idx_account_remember_tokens_account ON account_remember_tokens(account_id);
-- Who acted: the account and the name it had (no foreign key: accounts are kept, and the log is append-only).
ALTER TABLE audit_log ADD COLUMN actor_account_id INTEGER;
ALTER TABLE audit_log ADD COLUMN actor_name VARCHAR(200);
