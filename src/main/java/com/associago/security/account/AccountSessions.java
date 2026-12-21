package com.associago.security.account;

import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * Signed-in sessions (B-15, TRD-SEC-009): a random token per sign-in, kept in memory, sent by the app in
 * {@value #HEADER}. A session ends at logout, after {@code associago.auth.idle-minutes} without requests,
 * or when the backend restarts. Setup tokens open only the creation of the first account of an
 * association that still has its old single password (migration from earlier versions).
 */
@Component
public class AccountSessions {

    public static final String HEADER = "X-Session-Token";
    static final Duration SETUP_LIFETIME = Duration.ofMinutes(10);

    private final SecureRandom random = new SecureRandom();
    private final Map<String, Session> sessions = new ConcurrentHashMap<>();
    private final Map<String, Setup> setups = new ConcurrentHashMap<>();
    private final Duration idle;
    private final Clock clock;

    @Autowired
    public AccountSessions(@Value("${associago.auth.idle-minutes:30}") long idleMinutes) {
        this(Duration.ofMinutes(idleMinutes), Clock.systemUTC());
    }

    AccountSessions(Duration idle, Clock clock) {
        this.idle = idle;
        this.clock = clock;
    }

    /** Opens a session; every sign-in gets a new token. */
    public String open(AccountPrincipal principal) {
        String token = newToken();
        sessions.put(token, new Session(principal, clock.instant()));
        return token;
    }

    /** The principal of a live session, which counts as activity; empty when unknown or idle too long. */
    public Optional<AccountPrincipal> resolve(String token) {
        if (token == null || token.isBlank()) {
            return Optional.empty();
        }
        Session session = sessions.get(token);
        if (session == null) {
            return Optional.empty();
        }
        Instant now = clock.instant();
        if (session.lastSeen().plus(idle).isBefore(now)) {
            sessions.remove(token);
            return Optional.empty();
        }
        sessions.put(token, new Session(session.principal(), now));
        return Optional.of(session.principal());
    }

    public void close(String token) {
        if (token != null) {
            sessions.remove(token);
        }
    }

    /** Ends every session of an account (deactivated, role or password changed by an administrator). */
    public void closeAccount(Long accountId) {
        sessions.values().removeIf(session -> accountId.equals(session.principal().accountId()));
    }

    /** Refreshes the name and role an open session carries, after the account changed. */
    public void refresh(AppAccount account) {
        sessions.replaceAll((token, session) -> account.getId().equals(session.principal().accountId())
                ? new Session(AccountPrincipal.of(account), session.lastSeen()) : session);
    }

    public String openSetup(Long associationId) {
        String token = newToken();
        setups.put(token, new Setup(associationId, clock.instant().plus(SETUP_LIFETIME)));
        return token;
    }

    /** The association a setup token was given for; the token can be used once. */
    public Optional<Long> consumeSetup(String token) {
        Setup setup = token == null ? null : setups.remove(token);
        if (setup == null || setup.expiresAt().isBefore(clock.instant())) {
            return Optional.empty();
        }
        return Optional.of(setup.associationId());
    }

    private String newToken() {
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private record Session(AccountPrincipal principal, Instant lastSeen) {
    }

    private record Setup(Long associationId, Instant expiresAt) {
    }
}
