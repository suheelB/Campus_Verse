package com.campusverse.clubs.service;

import com.campusverse.clubs.domain.Club;
import com.campusverse.clubs.dto.ClubAnalyticsDto;
import com.campusverse.clubs.dto.RecentClubEventDto;
import com.campusverse.collaboration.service.CollaborationAccessService;
import com.campusverse.events.domain.Event;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ClubAnalyticsService {

    private final JdbcTemplate jdbc;
    private final CollaborationAccessService access;

    public ClubAnalyticsDto analytics(UUID clubId, UUID actorId, UUID collegeId) {
        Club club = access.clubInCollege(clubId, collegeId);
        access.requireClubManager(club, actorId, collegeId);

        long activeMembers = count(
                "SELECT COUNT(*) FROM memberships WHERE club_id = ? AND status = 'ACTIVE'", clubId);
        long pendingApplications = count(
                "SELECT COUNT(*) FROM memberships WHERE club_id = ? AND status = 'PENDING'", clubId);

        long totalEvents = count(
                "SELECT COUNT(*) FROM events WHERE primary_club_id = ? AND college_id = ?", clubId, collegeId);
        long publishedEvents = count(
                "SELECT COUNT(*) FROM events WHERE primary_club_id = ? AND college_id = ? AND status = 'PUBLISHED'",
                clubId, collegeId);
        long upcomingEvents = count(
                "SELECT COUNT(*) FROM events WHERE primary_club_id = ? AND college_id = ? " +
                        "AND status = 'PUBLISHED' AND ends_at >= NOW()", clubId, collegeId);

        long totalRegistrations = count(
                "SELECT COUNT(*) FROM event_registrations r JOIN events e ON e.id = r.event_id " +
                        "WHERE e.primary_club_id = ? AND e.college_id = ? " +
                        "AND r.status IN ('REGISTERED', 'ATTENDED')", clubId, collegeId);
        long totalAttendance = count(
                "SELECT COUNT(*) FROM event_attendance a JOIN events e ON e.id = a.event_id " +
                        "WHERE e.primary_club_id = ? AND e.college_id = ?", clubId, collegeId);
        double attendanceRate = totalRegistrations == 0
                ? 0.0
                : Math.min(100.0, Math.round((totalAttendance / (double) totalRegistrations) * 1000.0) / 10.0);

        long taskTotal = count("SELECT COUNT(*) FROM tasks WHERE club_id = ?", clubId);
        long taskCompleted = count(
                "SELECT COUNT(*) FROM tasks WHERE club_id = ? AND status = 'COMPLETED'", clubId);
        long volunteerOpportunities = count(
                "SELECT COUNT(*) FROM volunteer_opportunities WHERE club_id = ?", clubId);
        long approvedVolunteers = count(
                "SELECT COUNT(*) FROM volunteer_applications a " +
                        "JOIN volunteer_opportunities o ON o.id = a.opportunity_id " +
                        "WHERE o.club_id = ? AND a.status = 'APPROVED'", clubId);

        long discussionThreads = count(
                "SELECT COUNT(*) FROM discussion_threads WHERE club_id = ?", clubId);
        long discussionMessages = count(
                "SELECT COUNT(*) FROM discussion_messages m " +
                        "JOIN discussion_threads t ON t.id = m.thread_id WHERE t.club_id = ?", clubId);
        long polls = count("SELECT COUNT(*) FROM club_polls WHERE club_id = ?", clubId);
        long pollVotes = count(
                "SELECT COUNT(*) FROM club_poll_votes v JOIN club_polls p ON p.id = v.poll_id " +
                        "WHERE p.club_id = ?", clubId);

        List<RecentClubEventDto> recentEvents = jdbc.query(
                "SELECT e.id, e.title, e.starts_at, e.status, " +
                        "(SELECT COUNT(*) FROM event_registrations r WHERE r.event_id = e.id " +
                        " AND r.status IN ('REGISTERED', 'ATTENDED')) AS registered_count, " +
                        "(SELECT COUNT(*) FROM event_attendance a WHERE a.event_id = e.id) AS attended_count " +
                        "FROM events e WHERE e.primary_club_id = ? AND e.college_id = ? " +
                        "ORDER BY e.starts_at DESC LIMIT 5",
                (rs, rowNum) -> new RecentClubEventDto(
                        rs.getObject("id", UUID.class),
                        rs.getString("title"),
                        rs.getTimestamp("starts_at").toInstant(),
                        Event.Status.valueOf(rs.getString("status")),
                        rs.getLong("registered_count"),
                        rs.getLong("attended_count")),
                clubId, collegeId);

        return new ClubAnalyticsDto(
                club.getId(),
                club.getName(),
                activeMembers,
                pendingApplications,
                totalEvents,
                publishedEvents,
                upcomingEvents,
                totalRegistrations,
                totalAttendance,
                attendanceRate,
                taskTotal,
                taskCompleted,
                taskTotal - taskCompleted,
                volunteerOpportunities,
                approvedVolunteers,
                discussionThreads,
                discussionMessages,
                polls,
                pollVotes,
                Instant.now(),
                recentEvents);
    }

    private long count(String sql, Object... args) {
        Long value = jdbc.queryForObject(sql, Long.class, args);
        return value == null ? 0L : value;
    }
}
