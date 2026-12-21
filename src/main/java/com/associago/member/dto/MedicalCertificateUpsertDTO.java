package com.associago.member.dto;

import java.time.LocalDate;

public record MedicalCertificateUpsertDTO(
    // The person (users.id, ADR-015); "memberId" is still accepted from older clients.
    @com.fasterxml.jackson.annotation.JsonAlias("memberId") Long userId,
    Long associationId,
    String certificateType,
    LocalDate issueDate,
    LocalDate expiryDate,
    String issuedBy,
    String medicalFacility,
    String notes
) {}
