package com.associago.security.dto;

/**
 * Recovery of access with the association's tax code. {@code username} names the administrator whose
 * password is set again; associations of earlier versions, without accounts, do not need it.
 */
public record PasswordResetRequest(
        Long associationId,
        String fiscalCode,
        String newPassword,
        String username
) {}
