package com.associago.volunteer.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record VolunteerDTO(
        Long id,
        Long userId,
        Long associationId,
        String skills,
        String availability,
        String status,
        String notes,
        LocalDateTime createdAt,
        LocalDateTime updatedAt,
        BigDecimal hours
) {}
