-- Suite channel with LibrePM: the same change as SQLite V54 (peers, pairing codes, outbox, inbox, links).
CREATE TABLE suite_peers (
    id bigint NOT NULL AUTO_INCREMENT,
    association_id bigint NOT NULL,
    app varchar(32) NOT NULL,
    label varchar(200) NOT NULL,
    base_url varchar(255) NOT NULL,
    inbound_token_hash varchar(64) NOT NULL,
    outbound_token text NOT NULL,
    paired_at datetime(6) NOT NULL,
    revoked_at datetime(6) NULL,
    last_contact_at datetime(6) NULL,
    PRIMARY KEY (id),
    CONSTRAINT ux_suite_peers_token UNIQUE (inbound_token_hash),
    CONSTRAINT fk_suite_peers_association FOREIGN KEY (association_id) REFERENCES associations(id) ON DELETE CASCADE
);
CREATE INDEX idx_suite_peers_association ON suite_peers(association_id);
CREATE TABLE suite_pairing_codes (
    id bigint NOT NULL AUTO_INCREMENT,
    association_id bigint NOT NULL,
    code_hash varchar(64) NOT NULL,
    expires_at datetime(6) NOT NULL,
    attempts int NOT NULL DEFAULT 0,
    used_at datetime(6) NULL,
    created_at datetime(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT ux_suite_pairing_codes_hash UNIQUE (code_hash),
    CONSTRAINT fk_suite_pairing_codes_association FOREIGN KEY (association_id) REFERENCES associations(id) ON DELETE CASCADE
);
CREATE INDEX idx_suite_pairing_codes_association ON suite_pairing_codes(association_id);
CREATE TABLE suite_outbox (
    id bigint NOT NULL AUTO_INCREMENT,
    peer_id bigint NOT NULL,
    event_key varchar(191) NOT NULL,
    type varchar(64) NOT NULL,
    payload_json text NOT NULL,
    created_at datetime(6) NOT NULL,
    attempts int NOT NULL DEFAULT 0,
    next_attempt_at datetime(6) NOT NULL,
    delivered_at datetime(6) NULL,
    last_error varchar(500) NULL,
    PRIMARY KEY (id),
    CONSTRAINT ux_suite_outbox_key UNIQUE (peer_id, event_key),
    CONSTRAINT fk_suite_outbox_peer FOREIGN KEY (peer_id) REFERENCES suite_peers(id) ON DELETE CASCADE
);
CREATE INDEX idx_suite_outbox_due ON suite_outbox(delivered_at, next_attempt_at);
CREATE TABLE suite_inbox (
    id bigint NOT NULL AUTO_INCREMENT,
    peer_id bigint NOT NULL,
    event_key varchar(191) NOT NULL,
    type varchar(64) NOT NULL,
    payload_json text NOT NULL,
    received_at datetime(6) NOT NULL,
    outcome varchar(20) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT ux_suite_inbox_key UNIQUE (peer_id, event_key),
    CONSTRAINT fk_suite_inbox_peer FOREIGN KEY (peer_id) REFERENCES suite_peers(id) ON DELETE CASCADE
);
CREATE TABLE suite_links (
    id bigint NOT NULL AUTO_INCREMENT,
    association_id bigint NOT NULL,
    peer_app varchar(32) NOT NULL,
    peer_type varchar(64) NOT NULL,
    peer_ref varchar(191) NOT NULL,
    code varchar(200) NULL,
    label varchar(200) NOT NULL,
    state varchar(40) NULL,
    local_type varchar(40) NULL,
    local_id bigint NULL,
    cached_at datetime(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT ux_suite_links_ref UNIQUE (association_id, peer_app, peer_type, peer_ref),
    CONSTRAINT fk_suite_links_association FOREIGN KEY (association_id) REFERENCES associations(id) ON DELETE CASCADE
);
