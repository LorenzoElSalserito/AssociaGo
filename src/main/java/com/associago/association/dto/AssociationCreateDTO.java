package com.associago.association.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

/**
 * A new association. With {@code adminUsername} and {@code adminName} its first administrator account is
 * created with the same password (B-15); without them the association opens once with that password
 * to set its first account up, like the associations of earlier versions.
 */
public record AssociationCreateDTO(
        @NotBlank String name,
        String slug,
        @NotBlank @Email String email,
        String password,
        String taxCode,
        String type,
        String adminUsername,
        String adminName
) {}
