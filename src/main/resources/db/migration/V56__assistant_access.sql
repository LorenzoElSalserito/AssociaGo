-- AI assistants (TRD-AIA-001/002, ADR-020): personal tokens of the accounts, and what each association allows.
-- Only the SHA-256 of a token is stored; revoked and expired tokens stay as a trace. No settings row = off.
CREATE TABLE personal_access_tokens (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    account_id INTEGER NOT NULL,
    name VARCHAR(80) NOT NULL,
    token_hash VARCHAR(64) NOT NULL UNIQUE,
    token_hint VARCHAR(8) NOT NULL,
    scopes VARCHAR(300) NOT NULL,
    created_at TIMESTAMP NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    last_used_at TIMESTAMP,
    revoked_at TIMESTAMP,
    FOREIGN KEY (account_id) REFERENCES app_accounts(id) ON DELETE CASCADE
);
CREATE INDEX idx_personal_access_tokens_account ON personal_access_tokens(account_id);
CREATE TABLE association_assistant_settings (
    association_id INTEGER PRIMARY KEY,
    enabled BOOLEAN NOT NULL DEFAULT 0,
    people_allowed BOOLEAN NOT NULL DEFAULT 0,
    updated_by INTEGER,
    updated_at TIMESTAMP NOT NULL,
    FOREIGN KEY (association_id) REFERENCES associations(id) ON DELETE CASCADE
);
