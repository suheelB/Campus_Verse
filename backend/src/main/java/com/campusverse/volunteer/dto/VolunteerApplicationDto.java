package com.campusverse.volunteer.dto;

import com.campusverse.volunteer.domain.VolunteerApplication;

import java.time.Instant;
import java.util.UUID;

public record VolunteerApplicationDto(
        UUID id,
        UUID opportunityId,
        String opportunityTitle,
        UUID volunteerId,
        String volunteerName,
        String volunteerEmail,
        VolunteerApplication.Status status,
        String message,
        String decisionNote,
        Instant appliedAt,
        Instant decidedAt,
        String decidedByName
) {
}
