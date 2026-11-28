package com.campusverse.passport.dto;

import java.time.Instant;
import java.util.UUID;

public record PassportContributionDto(
        PassportContributionType type,
        UUID referenceId,
        String title,
        String organization,
        Instant occurredAt,
        Integer hours,
        String detail
) {
}
