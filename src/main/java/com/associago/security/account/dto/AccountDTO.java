package com.associago.security.account.dto;

import com.associago.security.account.AppAccount;
import com.associago.security.account.AccountRole;
import java.time.LocalDateTime;

/** An account as the app shows it; never the password hash. */
public record AccountDTO(Long id, String username, String displayName, AccountRole role, boolean active,
                         boolean mustChangePassword, LocalDateTime lastLoginAt, LocalDateTime createdAt) {

    public static AccountDTO of(AppAccount account) {
        return new AccountDTO(account.getId(), account.getUsername(), account.getDisplayName(), account.getRole(),
                account.isActive(), account.isMustChangePassword(), account.getLastLoginAt(), account.getCreatedAt());
    }
}
