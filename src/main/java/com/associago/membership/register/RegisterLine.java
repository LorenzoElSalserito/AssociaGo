package com.associago.membership.register;

import java.time.LocalDate;

/**
 * One member as the register shows them: number, identity at the last event,
 * admission and (when they left) exit date and reason.
 */
public record RegisterLine(
        Integer registerNumber,
        Long userAssociationId,
        Long userId,
        String lastName,
        String firstName,
        String taxCode,
        LocalDate birthDate,
        String cardNumber,
        LocalDate admissionDate,
        LocalDate exitDate,
        String exitReason,
        String status,
        boolean fromMigration
) {
}
