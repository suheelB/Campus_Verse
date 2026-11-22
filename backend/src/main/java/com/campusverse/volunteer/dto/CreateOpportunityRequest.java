package com.campusverse.volunteer.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record CreateOpportunityRequest(
        @NotBlank @Size(max = 255) String title,
        @Size(max = 10000) String description,
        UUID clubId,
        @Size(max = 100) String role,
        List<@Size(max = 100) String> requiredSkills,
        @PositiveOrZero Integer hoursCommitted,
        @PositiveOrZero Integer slots,
        Instant startsAt,
        Instant endsAt
) {
}
