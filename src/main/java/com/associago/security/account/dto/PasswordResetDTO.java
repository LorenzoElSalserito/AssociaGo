package com.associago.security.account.dto;

/** A new password set by an administrator: the person changes it at the next sign-in. */
public record PasswordResetDTO(String password) {
}
