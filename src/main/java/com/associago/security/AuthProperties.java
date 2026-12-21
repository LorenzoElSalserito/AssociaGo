package com.associago.security;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

@Component
@ConfigurationProperties(prefix = "associago.auth")
public class AuthProperties {

    /**
     * False (desktop, dev): the backend listens on 127.0.0.1 and every call carries the per-launch token.
     * True (server profile): no per-launch token; the named-account session decides (B-15). There is no
     * OAuth/OIDC login (owner decision of 2026-12-17).
     */
    private boolean enabled = false;

    public boolean isEnabled() {
        return enabled;
    }

    public void setEnabled(boolean enabled) {
        this.enabled = enabled;
    }
}
