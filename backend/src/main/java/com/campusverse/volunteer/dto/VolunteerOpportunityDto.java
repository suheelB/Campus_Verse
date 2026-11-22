package com.campusverse.volunteer.dto;

import com.campusverse.volunteer.domain.VolunteerOpportunity;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record VolunteerOpportunityDto(
        UUID id,
        UUID collegeId,
        UUID clubId,
        String clubName,
        String title,
        String description,
        String role,
        VolunteerOpportunity.Status status,
        List<String> requiredSkills,
        Integer hoursCommitted,
        Integer slots,
        Instant startsAt,
        Instant endsAt,
        UUID createdById,
        String createdByName,
        long applicationCount,
        long approvedCount,
        String myApplicationStatus,
        Instant createdAt
) {
}
