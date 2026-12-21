package com.associago.suite;

import com.associago.shared.secret.SecretCipher;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.stereotype.Repository;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/** Rows of {@code suite_peers}: inbound tokens only as SHA-256, outbound tokens encrypted at rest (ADR-017). */
@Repository
public class SuitePeers {

    private static final String COLUMNS = "id, association_id, app, label, base_url, outbound_token, paired_at,"
            + " revoked_at, last_contact_at, cert_fingerprint, local_cert_fingerprint, cert_changed_at";

    private final JdbcTemplate jdbc;
    private final SecretCipher cipher;

    public SuitePeers(JdbcTemplate jdbc, SecretCipher cipher) {
        this.jdbc = jdbc;
        this.cipher = cipher;
    }

    public List<SuitePeer> ofAssociation(long associationId) {
        return jdbc.query("SELECT " + COLUMNS + " FROM suite_peers WHERE association_id = ? ORDER BY id DESC",
                this::row, associationId);
    }

    public Optional<SuitePeer> active(long associationId, String app) {
        return jdbc.query("SELECT " + COLUMNS + " FROM suite_peers WHERE association_id = ? AND app = ?"
                + " AND revoked_at IS NULL", this::row, associationId, app).stream().findFirst();
    }

    /** The active pairing of the association (INT1: one other app, LibrePM). */
    public Optional<SuitePeer> active(long associationId) {
        return jdbc.query("SELECT " + COLUMNS + " FROM suite_peers WHERE association_id = ? AND revoked_at IS NULL"
                + " ORDER BY id DESC", this::row, associationId).stream().findFirst();
    }

    public Optional<SuitePeer> find(long id) {
        return jdbc.query("SELECT " + COLUMNS + " FROM suite_peers WHERE id = ?", this::row, id).stream().findFirst();
    }

    /** The active peer that holds this inbound token. */
    public Optional<SuitePeer> byInboundToken(String token) {
        if (token == null || token.isBlank()) {
            return Optional.empty();
        }
        return jdbc.query("SELECT " + COLUMNS + " FROM suite_peers WHERE inbound_token_hash = ? AND revoked_at IS NULL",
                this::row, SuiteCrypto.sha256(token.trim())).stream().findFirst();
    }

    public long insert(long associationId, String app, String label, String baseUrl, String inboundToken,
                       String outboundToken, LocalDateTime now) {
        return insert(associationId, app, label, baseUrl, inboundToken, outboundToken, now, null, null);
    }

    /** A pairing; on the local network with the pinned fingerprint and this installation's one at the time. */
    public long insert(long associationId, String app, String label, String baseUrl, String inboundToken,
                       String outboundToken, LocalDateTime now, String certFingerprint, String localCertFingerprint) {
        GeneratedKeyHolder keys = new GeneratedKeyHolder();
        jdbc.update(connection -> {
            var statement = connection.prepareStatement("INSERT INTO suite_peers (association_id, app, label, base_url,"
                    + " inbound_token_hash, outbound_token, paired_at, cert_fingerprint, local_cert_fingerprint)"
                    + " VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)", new String[] {"id"});
            statement.setLong(1, associationId);
            statement.setString(2, app);
            statement.setString(3, label);
            statement.setString(4, baseUrl);
            statement.setString(5, SuiteCrypto.sha256(inboundToken));
            statement.setString(6, cipher.encrypt(outboundToken));
            statement.setTimestamp(7, Timestamp.valueOf(now));
            statement.setString(8, certFingerprint);
            statement.setString(9, localCertFingerprint);
            return statement;
        }, keys);
        return keys.getKey().longValue();
    }

    public void revoke(long id, LocalDateTime now) {
        jdbc.update("UPDATE suite_peers SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL", Timestamp.valueOf(now), id);
    }

    /**
     * Ends the pairings made on the local network with this installation's certificate {@code localFingerprint}
     * ("Regenerate"); the pairings of other installations sharing the database stay. Answers how many ended.
     */
    public int revokeLan(String localFingerprint, LocalDateTime now) {
        return jdbc.update("UPDATE suite_peers SET revoked_at = ? WHERE revoked_at IS NULL AND cert_fingerprint IS NOT NULL"
                + " AND local_cert_fingerprint = ?", Timestamp.valueOf(now), localFingerprint);
    }

    /**
     * The other app presented another certificate than the pinned one: the pairing stops working until paired again.
     * Kept in its own transaction, so the refusal that follows does not undo it.
     */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void certificateChanged(long id, LocalDateTime now) {
        jdbc.update("UPDATE suite_peers SET cert_changed_at = ? WHERE id = ? AND cert_changed_at IS NULL",
                Timestamp.valueOf(now), id);
    }

    /** Records a contact; written at most once a minute per peer. */
    public void touch(long id, LocalDateTime now) {
        jdbc.update("UPDATE suite_peers SET last_contact_at = ? WHERE id = ? AND (last_contact_at IS NULL OR last_contact_at < ?)",
                Timestamp.valueOf(now), id, Timestamp.valueOf(now.minusMinutes(1)));
    }

    private SuitePeer row(ResultSet rs, int index) throws SQLException {
        return new SuitePeer(rs.getLong("id"), rs.getLong("association_id"), rs.getString("app"), rs.getString("label"),
                rs.getString("base_url"), cipher.decryptOrNull(rs.getString("outbound_token"), "suite token"),
                time(rs, "paired_at"), time(rs, "revoked_at"), time(rs, "last_contact_at"), rs.getString("cert_fingerprint"),
                rs.getString("local_cert_fingerprint"), time(rs, "cert_changed_at"));
    }

    static LocalDateTime time(ResultSet rs, String column) throws SQLException {
        Timestamp value = rs.getTimestamp(column);
        return value == null ? null : value.toLocalDateTime();
    }
}
