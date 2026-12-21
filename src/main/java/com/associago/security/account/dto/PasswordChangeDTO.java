package com.associago.security.account.dto;

/** A person's own new password; the current one is asked again. */
public record PasswordChangeDTO(String currentPassword, String newPassword) {
}
