package com.campusverse.passport.dto;

public record PassportSummaryDto(
        long verifiedEvents,
        long completedTasks,
        long volunteerPlacements,
        int volunteerHours,
        long activeClubs,
        long leadershipRoles
) {
}
