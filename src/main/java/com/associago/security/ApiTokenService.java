package com.associago.security;

import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;

/**
 * Per-launch secret that separates the user's AssociaGo app from anything else
 * reaching the local port (ADR-014). Generated at startup, published only in
 * the owner-only {@code connection.json}, never stored in the database or logs.
 */
@Component
public class ApiTokenService {

    /** Request header that carries the token. */
    public static final String HEADER = "X-AssociaGo-Token";

    private final String token;

    public ApiTokenService() {
        byte[] bytes = new byte[32];
        new SecureRandom().nextBytes(bytes);
        this.token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    public String token() {
        return token;
    }

    /** Constant-time comparison, so the response time reveals nothing about the token. */
    public boolean matches(String candidate) {
        if (candidate == null) {
            return false;
        }
        return MessageDigest.isEqual(token.getBytes(StandardCharsets.US_ASCII), candidate.getBytes(StandardCharsets.US_ASCII));
    }
}
