package com.associago.security.account;

import java.io.Serializable;

/** Who a signed-in request belongs to: the account, its association and its role (B-15). */
public record AccountPrincipal(Long accountId, Long associationId, String username, String displayName,
                               AccountRole role) implements Serializable {

    public static AccountPrincipal of(AppAccount account) {
        return new AccountPrincipal(account.getId(), account.getAssociationId(), account.getUsername(),
                account.getDisplayName(), account.getRole());
    }
}
