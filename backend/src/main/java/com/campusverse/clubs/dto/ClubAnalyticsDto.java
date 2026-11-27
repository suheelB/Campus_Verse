package com.campusverse.clubs.dto;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record ClubAnalyticsDto(
        UUID clubId,
        String clubName,
        long activeMembers,
        long pendingApplications,
        long totalEvents,
        long publishedEvents,
        long upcomingEvents,
        long totalRegistrations,
        long totalAttendance,
        double attendanceRatePercent,
        long taskTotal,
        long taskCompleted,
        long taskOpen,
        long volunteerOpportunities,
        long approvedVolunteers,
        long discussionThreads,
        long discussionMessages,
        long polls,
        long pollVotes,
        Instant generatedAt,
        List<RecentClubEventDto> recentEvents
) {
}
