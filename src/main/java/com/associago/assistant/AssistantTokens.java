package com.associago.assistant;

import com.associago.security.account.AccountPrincipal;
import com.associago.security.account.AccountRole;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.LocalDateTime;
import java.util.EnumSet;
import java.util.HexFormat;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.stereotype.Repository;

/** Rows of {@code personal_access_tokens}: only the SHA-256 of a token is ever stored. */
@Repository
public class AssistantTokens {

    private static final String COLUMNS = "id, account_id, name, token_hint, scopes, created_at, expires_at,"
            + " last_used_at, revoked_at";
    private static final String ACTIVE = " revoked_at IS NULL AND expires_at > ?";

    private final JdbcTemplate jdbc;

    public AssistantTokens(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<AssistantToken> active(long accountId, LocalDateTime now) {
        return jdbc.query("SELECT " + COLUMNS + " FROM personal_access_tokens WHERE account_id = ? AND" + ACTIVE
                + " ORDER BY id DESC", AssistantTokens::row, accountId, Timestamp.valueOf(now));
    }

    public Optional<AssistantToken> active(long accountId, long id, LocalDateTime now) {
        return active(accountId, now).stream().filter(token -> token.id() == id).findFirst();
    }

    /**
     * The caller behind a token that still works, or empty: unknown, expired, revoked, of a disabled account or of an
     * archived association. One query, so role, account and association settings are always those of this moment.
     */
    public Optional<AssistantCaller> caller(String raw, LocalDateTime now) {
        return jdbc.query("SELECT t.id, t.name, t.scopes, a.id AS account_id, a.association_id, a.username,"
                        + " a.display_name, a.role, s.enabled, s.people_allowed"
                        + " FROM personal_access_tokens t JOIN app_accounts a ON a.id = t.account_id"
                        + " JOIN associations o ON o.id = a.association_id"
                        + " LEFT JOIN association_assistant_settings s ON s.association_id = a.association_id"
                        + " WHERE t.token_hash = ? AND t.revoked_at IS NULL AND t.expires_at > ? AND a.active = ?"
                        + " AND o.archived_at IS NULL",
                (rs, index) -> caller(rs), hash(raw), Timestamp.valueOf(now), true).stream().findFirst();
    }

    private static AssistantCaller caller(ResultSet rs) throws SQLException {
        AccountPrincipal account = new AccountPrincipal(rs.getLong("account_id"), rs.getLong("association_id"),
                rs.getString("username"), rs.getString("display_name"), AccountRole.valueOf(rs.getString("role")));
        Set<AssistantScope> scopes = EnumSet.copyOf(AssistantScope.allowed(account.role(), rs.getBoolean("people_allowed")));
        scopes.retainAll(AssistantScope.split(rs.getString("scopes")));
        return new AssistantCaller(rs.getLong("id"), rs.getString("name"), account, rs.getBoolean("enabled"), scopes);
    }

    public long insert(long accountId, String name, String raw, Set<AssistantScope> scopes, LocalDateTime now,
                       LocalDateTime expiresAt) {
        GeneratedKeyHolder keys = new GeneratedKeyHolder();
        jdbc.update(connection -> {
            var statement = connection.prepareStatement("INSERT INTO personal_access_tokens (account_id, name, token_hash,"
                    + " token_hint, scopes, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?)", new String[] {"id"});
            statement.setLong(1, accountId);
            statement.setString(2, name);
            statement.setString(3, hash(raw));
            statement.setString(4, raw.substring(raw.length() - 4));
            statement.setString(5, AssistantScope.join(scopes));
            statement.setTimestamp(6, Timestamp.valueOf(now));
            statement.setTimestamp(7, Timestamp.valueOf(expiresAt));
            return statement;
        }, keys);
        return keys.getKey().longValue();
    }

    public void revoke(long id, LocalDateTime now) {
        jdbc.update("UPDATE personal_access_tokens SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL",
                Timestamp.valueOf(now), id);
    }

    /** Every token of an account ends with its password and when the account is disabled. */
    public void revokeAll(long accountId, LocalDateTime now) {
        jdbc.update("UPDATE personal_access_tokens SET revoked_at = ? WHERE account_id = ? AND revoked_at IS NULL",
                Timestamp.valueOf(now), accountId);
    }

    /** Records a use; written at most once a minute per token. */
    public void touch(long id, LocalDateTime now) {
        jdbc.update("UPDATE personal_access_tokens SET last_used_at = ? WHERE id = ? AND (last_used_at IS NULL OR last_used_at < ?)",
                Timestamp.valueOf(now), id, Timestamp.valueOf(now.minusMinutes(1)));
    }

    private static AssistantToken row(ResultSet rs, int index) throws SQLException {
        return new AssistantToken(rs.getLong("id"), rs.getLong("account_id"), rs.getString("name"), rs.getString("token_hint"),
                AssistantScope.split(rs.getString("scopes")), time(rs, "created_at"), time(rs, "expires_at"),
                time(rs, "last_used_at"), time(rs, "revoked_at"));
    }

    private static LocalDateTime time(ResultSet rs, String column) throws SQLException {
        Timestamp value = rs.getTimestamp(column);
        return value == null ? null : value.toLocalDateTime();
    }

    private static String hash(String raw) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(raw.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
