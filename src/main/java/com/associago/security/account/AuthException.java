package com.associago.security.account;

import com.associago.shared.i18n.LocalizedException;
import org.springframework.http.HttpStatus;

/** A refused sign-in or request (401, 403, 429), with its text in the message bundles. */
public class AuthException extends LocalizedException {

    private final HttpStatus status;

    public AuthException(HttpStatus status, String code, Object... args) {
        super(code, args);
        this.status = status;
    }

    public HttpStatus getStatus() {
        return status;
    }
}
