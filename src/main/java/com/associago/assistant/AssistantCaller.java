package com.associago.assistant;

import com.associago.security.account.AccountPrincipal;
import java.util.Set;

/**
 * Who calls the local API: the token, its account and what it may do now, that is what the token, the role of the
 * account and the association all allow.
 */
public record AssistantCaller(long tokenId, String tokenName, AccountPrincipal account, boolean enabled,
                              Set<AssistantScope> scopes) {

    /** Request attribute the filter leaves for the controller. */
    public static final String ATTRIBUTE = "com.associago.assistant.AssistantCaller";

    public boolean may(AssistantScope scope) {
        return scopes.contains(scope);
    }
}
