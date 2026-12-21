package com.associago.security.account.dto;

import com.associago.security.account.AccountRole;

/** Name, role and whether the account can sign in; null leaves a field as it is. */
public record AccountUpdateDTO(String displayName, AccountRole role, Boolean active) {
}
