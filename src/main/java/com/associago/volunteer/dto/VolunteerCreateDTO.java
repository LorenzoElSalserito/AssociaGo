package com.associago.volunteer.dto;

import jakarta.validation.constraints.NotNull;

public record VolunteerCreateDTO(
        // The person (users.id, ADR-015); "memberId" is still accepted from older clients.
        @NotNull @com.fasterxml.jackson.annotation.JsonAlias("memberId") Long userId,
        String skills,
        String availability,
        String status,
        String notes
) {}
