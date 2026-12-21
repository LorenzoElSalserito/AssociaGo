package com.associago.security.account.dto;

import com.associago.security.account.AccountRole;

/** A new account: the administrator gives a first password, which the person changes at the first sign-in. */
public record AccountCreateDTO(String username, String displayName, AccountRole role, String password) {
}
