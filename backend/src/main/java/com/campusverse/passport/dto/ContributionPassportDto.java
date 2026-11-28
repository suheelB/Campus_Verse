package com.campusverse.passport.dto;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record ContributionPassportDto(
        UUID userId,
        String displayName,
        String email,
        UUID collegeId,
        String collegeName,
        Instant generatedAt,
        PassportSummaryDto summary,
        List<PassportClubDto> clubs,
        List<PassportContributionDto> timeline
) {
}
