-- Suite channel with LibrePM (contract 0.7 §Suite, owner decision of 2026-12-17): pairing, read API and events.
-- Nothing happens until someone pairs the association with the other app. Only references
-- {id, code, label, state} and aggregates cross the boundary; tokens are kept hashed (inbound) or encrypted
-- at rest (outbound). A revoked pairing keeps its row and the cached references, read-only.
CREATE TABLE suite_peers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    association_id INTEGER NOT NULL,
    app VARCHAR(32) NOT NULL,
    label VARCHAR(200) NOT NULL,
    base_url VARCHAR(255) NOT NULL,
    inbound_token_hash VARCHAR(64) NOT NULL UNIQUE,
    outbound_token TEXT NOT NULL,
    paired_at TIMESTAMP NOT NULL,
    revoked_at TIMESTAMP,
    last_contact_at TIMESTAMP,
    FOREIGN KEY (association_id) REFERENCES associations(id) ON DELETE CASCADE
);
CREATE INDEX idx_suite_peers_association ON suite_peers(association_id);
-- One-time pairing codes: 8 characters, 5 minutes, one use; only the SHA-256 is stored.
CREATE TABLE suite_pairing_codes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    association_id INTEGER NOT NULL,
    code_hash VARCHAR(64) NOT NULL UNIQUE,
    expires_at TIMESTAMP NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    used_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL,
    FOREIGN KEY (association_id) REFERENCES associations(id) ON DELETE CASCADE
);
CREATE INDEX idx_suite_pairing_codes_association ON suite_pairing_codes(association_id);
-- Events for the other app: at-least-once delivery with backoff; the other app applies each key once.
CREATE TABLE suite_outbox (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    peer_id INTEGER NOT NULL,
    event_key VARCHAR(191) NOT NULL,
    type VARCHAR(64) NOT NULL,
    payload_json TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    next_attempt_at TIMESTAMP NOT NULL,
    delivered_at TIMESTAMP,
    last_error VARCHAR(500),
    FOREIGN KEY (peer_id) REFERENCES suite_peers(id) ON DELETE CASCADE,
    UNIQUE (peer_id, event_key)
);
CREATE INDEX idx_suite_outbox_due ON suite_outbox(delivered_at, next_attempt_at);
-- Events from the other app: the key makes a second delivery a no-op; unknown types are kept, not dropped.
CREATE TABLE suite_inbox (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    peer_id INTEGER NOT NULL,
    event_key VARCHAR(191) NOT NULL,
    type VARCHAR(64) NOT NULL,
    payload_json TEXT NOT NULL,
    received_at TIMESTAMP NOT NULL,
    outcome VARCHAR(20) NOT NULL,
    FOREIGN KEY (peer_id) REFERENCES suite_peers(id) ON DELETE CASCADE,
    UNIQUE (peer_id, event_key)
);
-- References to records of the other app (cache: the other app stays the source of truth), optionally linked
-- to a record of this association (for example a LibrePM stakeholder linked to a person of the registry).
CREATE TABLE suite_links (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    association_id INTEGER NOT NULL,
    peer_app VARCHAR(32) NOT NULL,
    peer_type VARCHAR(64) NOT NULL,
    peer_ref VARCHAR(191) NOT NULL,
    code VARCHAR(200),
    label VARCHAR(200) NOT NULL,
    state VARCHAR(40),
    local_type VARCHAR(40),
    local_id INTEGER,
    cached_at TIMESTAMP NOT NULL,
    FOREIGN KEY (association_id) REFERENCES associations(id) ON DELETE CASCADE,
    UNIQUE (association_id, peer_app, peer_type, peer_ref)
);
