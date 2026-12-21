package com.associago.security.account;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Optional;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * "Keep me signed in" (B-15): a random token the app keeps on this computer, exchanged for a new session
 * at the next start. Only its SHA-256 is stored; it lasts {@value #DAYS} days, ends at logout and with
 * every password change.
 */
@Component
public class RememberTokens {

    static final int DAYS = 30;

    private final RememberTokenRepository tokens;
    private final AppAccountRepository accounts;
    private final SecureRandom random = new SecureRandom();

    public RememberTokens(RememberTokenRepository tokens, AppAccountRepository accounts) {
        this.tokens = tokens;
        this.accounts = accounts;
    }

    @Transactional
    public String issue(Long accountId) {
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        String raw = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        RememberToken token = new RememberToken();
        token.setAccountId(accountId);
        token.setTokenHash(hash(raw));
        LocalDateTime now = LocalDateTime.now(ZoneOffset.UTC);
        token.setCreatedAt(now);
        token.setExpiresAt(now.plusDays(DAYS));
        tokens.save(token);
        return raw;
    }

    /** The active account a token still opens; an expired token is removed. */
    @Transactional
    public Optional<AppAccount> redeem(String raw) {
        if (raw == null || raw.isBlank()) {
            return Optional.empty();
        }
        Optional<RememberToken> found = tokens.findByTokenHash(hash(raw));
        if (found.isEmpty()) {
            return Optional.empty();
        }
        RememberToken token = found.get();
        LocalDateTime now = LocalDateTime.now(ZoneOffset.UTC);
        if (token.getExpiresAt().isBefore(now)) {
            tokens.delete(token);
            return Optional.empty();
        }
        Optional<AppAccount> account = accounts.findById(token.getAccountId()).filter(AppAccount::isActive);
        if (account.isPresent()) {
            token.setLastUsedAt(now);
            tokens.save(token);
        }
        return account;
    }

    @Transactional
    public void revoke(String raw) {
        if (raw != null && !raw.isBlank()) {
            tokens.findByTokenHash(hash(raw)).ifPresent(tokens::delete);
        }
    }

    @Transactional
    public void revokeAll(Long accountId) {
        tokens.deleteByAccountId(accountId);
    }

    static String hash(String raw) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(raw.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
