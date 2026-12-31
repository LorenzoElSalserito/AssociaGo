package com.associago.security.account;

import java.util.Set;

/**
 * The roles an account can have in its association (B-15, PLAN "Autorizzazione").
 * {@link #AUDITOR} and {@link #READ_ONLY} never write; what the others may change is decided by
 * {@link com.associago.security.access.AccessPolicy}.
 */
public enum AccountRole {
    ADMIN,
    PRESIDENT,
    SECRETARY,
    TREASURER,
    OPERATOR,
    AUDITOR,
    READ_ONLY;

    public static final Set<AccountRole> ALL = Set.of(values());

    public boolean readOnly() {
        return this == AUDITOR || this == READ_ONLY;
    }
}
