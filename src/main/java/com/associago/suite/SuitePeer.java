package com.associago.suite;

import java.time.LocalDateTime;

/**
 * The other app paired with one association; the outbound token is already decrypted. A pairing on the local network
 * (contract INT2) carries the pinned fingerprint of the other app's certificate ({@code certFingerprint}) and the one
 * of this installation's certificate when it was made ({@code localCertFingerprint}); on this computer both are null.
 */
public record SuitePeer(long id, long associationId, String app, String label, String baseUrl, String outboundToken,
                        LocalDateTime pairedAt, LocalDateTime revokedAt, LocalDateTime lastContactAt,
                        String certFingerprint, String localCertFingerprint, LocalDateTime certChangedAt) {

    public boolean active() {
        return revokedAt == null;
    }

    /** Paired on the local network: calls go over TLS to the pinned certificate. */
    public boolean lan() {
        return certFingerprint != null;
    }
}
