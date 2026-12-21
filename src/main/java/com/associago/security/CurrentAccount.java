package com.associago.security;

import com.associago.security.account.AccountPrincipal;
import com.associago.security.account.AuthException;
import java.util.Optional;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

/** The account of the current request, set by {@link SessionFilter} (B-15). */
public final class CurrentAccount {

    private CurrentAccount() {
    }

    public static Optional<AccountPrincipal> get() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        return authentication != null && authentication.getPrincipal() instanceof AccountPrincipal principal
                ? Optional.of(principal) : Optional.empty();
    }

    public static AccountPrincipal required() {
        return get().orElseThrow(() -> new AuthException(HttpStatus.UNAUTHORIZED, "auth.sessionRequired"));
    }
}
