package com.associago.security.account;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

/**
 * Limits wrong passwords (TRD-SEC-008): after {@value #FREE_ATTEMPTS} failures for the same association
 * and username, each further try waits longer, from 30 seconds up to 15 minutes. A correct password
 * clears the count. Kept in memory: a restart starts over, which a person at the computer could do anyway.
 */
@Component
public class LoginThrottle {

    static final int FREE_ATTEMPTS = 5;
    static final Duration FIRST_WAIT = Duration.ofSeconds(30);
    static final Duration LONGEST_WAIT = Duration.ofMinutes(15);

    private final Map<String, Failures> failures = new ConcurrentHashMap<>();
    private final Clock clock;

    public LoginThrottle() {
        this(Clock.systemUTC());
    }

    LoginThrottle(Clock clock) {
        this.clock = clock;
    }

    /** Refuses with 429 while the key has to wait. */
    public void check(Long associationId, String username) {
        Failures entry = failures.get(key(associationId, username));
        if (entry == null || entry.waitUntil() == null) {
            return;
        }
        long seconds = Duration.between(clock.instant(), entry.waitUntil()).toSeconds();
        if (seconds > 0) {
            throw new AuthException(HttpStatus.TOO_MANY_REQUESTS, "auth.tooManyAttempts", seconds + 1);
        }
    }

    public void failed(Long associationId, String username) {
        failures.compute(key(associationId, username), (key, entry) -> {
            int count = entry == null ? 1 : entry.count() + 1;
            Instant waitUntil = null;
            if (count >= FREE_ATTEMPTS) {
                long factor = 1L << Math.min(count - FREE_ATTEMPTS, 10);
                Duration wait = FIRST_WAIT.multipliedBy(factor);
                waitUntil = clock.instant().plus(wait.compareTo(LONGEST_WAIT) > 0 ? LONGEST_WAIT : wait);
            }
            return new Failures(count, waitUntil);
        });
    }

    public void succeeded(Long associationId, String username) {
        failures.remove(key(associationId, username));
    }

    private static String key(Long associationId, String username) {
        return associationId + "|" + (username == null ? "" : username.trim().toLowerCase(java.util.Locale.ROOT));
    }

    private record Failures(int count, Instant waitUntil) {
    }
}
