package com.campusverse.handover.service;

import com.campusverse.audit.service.AuditService;
import com.campusverse.clubs.domain.Club;
import com.campusverse.collaboration.service.CollaborationAccessService;
import com.campusverse.handover.dto.LeadershipHandoverDto;
import com.campusverse.identity.domain.User;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class LeadershipHandoverService {

    private static final List<String> STATUSES = List.of("DRAFT", "IN_PROGRESS", "COMPLETED");

    private final JdbcTemplate jdbc;
    private final CollaborationAccessService access;
    private final AuditService audit;

    public List<LeadershipHandoverDto> list(UUID clubId, UUID userId, UUID collegeId) {
        Club club = access.clubInCollege(clubId, collegeId);
        access.requireClubManager(club, userId, collegeId);
        return jdbc.query(baseQuery() + " WHERE h.club_id = ? AND h.college_id = ? " +
                        "ORDER BY h.created_at DESC",
                this::map, clubId, collegeId);
    }

    @Transactional
    public LeadershipHandoverDto create(LeadershipHandoverDto.CreateRequest request,
                                        UUID actorId, UUID collegeId) {
        User actor = access.activeUser(actorId, collegeId);
        Club club = access.clubInCollege(request.clubId(), collegeId);
        access.requireClubManager(club, actorId, collegeId);
        User outgoing = request.outgoingUserId() == null
                ? actor : requireMember(club, request.outgoingUserId(), collegeId);
        User incoming = request.incomingUserId() == null
                ? null : requireMember(club, request.incomingUserId(), collegeId);

        UUID id = jdbc.queryForObject(
                "INSERT INTO leadership_handovers (college_id, club_id, title, notes, responsibilities, " +
                        "status, outgoing_user_id, incoming_user_id, due_date, created_by) " +
                        "VALUES (?, ?, ?, ?, ?, 'DRAFT', ?, ?, ?, ?) RETURNING id",
                UUID.class, collegeId, club.getId(), request.title().trim(),
                trimToNull(request.notes()), trimToNull(request.responsibilities()),
                outgoing.getId(), incoming == null ? null : incoming.getId(), request.dueDate(),
                actor.getId());
        audit.record(collegeId, actorId, "HANDOVER_CREATE", "LEADERSHIP_HANDOVER", id,
                Map.of("clubId", club.getId().toString(), "title", request.title().trim()));
        return one(id, collegeId);
    }

    @Transactional
    public LeadershipHandoverDto update(UUID id, LeadershipHandoverDto.UpdateRequest request,
                                        UUID actorId, UUID collegeId) {
        LeadershipHandoverDto existing = one(id, collegeId);
        Club club = access.clubInCollege(existing.clubId(), collegeId);
        access.requireClubManager(club, actorId, collegeId);

        String title = request.title() == null || request.title().isBlank()
                ? existing.title() : request.title().trim();
        String status = request.status() == null ? existing.status() : request.status();
        if (!STATUSES.contains(status)) {
            throw new IllegalArgumentException("Invalid handover status");
        }
        UUID incomingId = existing.incomingUserId();
        if (request.incomingUserId() != null) {
            incomingId = requireMember(club, request.incomingUserId(), collegeId).getId();
        }
        LocalDate dueDate = request.dueDate() == null ? existing.dueDate() : request.dueDate();
        Instant completedAt = "COMPLETED".equals(status)
                ? (existing.completedAt() == null ? Instant.now() : existing.completedAt())
                : null;

        jdbc.update("UPDATE leadership_handovers SET title = ?, notes = ?, responsibilities = ?, " +
                        "status = ?, incoming_user_id = ?, due_date = ?, completed_at = ?, updated_at = NOW() " +
                        "WHERE id = ? AND college_id = ?",
                title,
                request.notes() == null ? existing.notes() : trimToNull(request.notes()),
                request.responsibilities() == null ? existing.responsibilities() : trimToNull(request.responsibilities()),
                status, incomingId, dueDate, completedAt == null ? null : Timestamp.from(completedAt),
                id, collegeId);
        audit.record(collegeId, actorId, "HANDOVER_UPDATE", "LEADERSHIP_HANDOVER", id,
                Map.of("status", status));
        return one(id, collegeId);
    }

    private User requireMember(Club club, UUID userId, UUID collegeId) {
        User user = access.activeUser(userId, collegeId);
        if (!access.isClubMember(club, user)) {
            throw new IllegalArgumentException("Handover participants must be active club members");
        }
        return user;
    }

    private LeadershipHandoverDto one(UUID id, UUID collegeId) {
        return jdbc.query(baseQuery() + " WHERE h.id = ? AND h.college_id = ?",
                this::map, id, collegeId).stream().findFirst()
                .orElseThrow(() -> new EntityNotFoundException("Leadership handover not found"));
    }

    private String baseQuery() {
        return "SELECT h.id, h.club_id, c.name AS club_name, h.title, h.notes, h.responsibilities, " +
                "h.status, h.outgoing_user_id, ou.display_name AS outgoing_name, h.incoming_user_id, " +
                "iu.display_name AS incoming_name, h.due_date, h.created_by, cu.display_name AS created_by_name, " +
                "h.created_at, h.updated_at, h.completed_at FROM leadership_handovers h " +
                "JOIN clubs c ON c.id = h.club_id JOIN users ou ON ou.id = h.outgoing_user_id " +
                "LEFT JOIN users iu ON iu.id = h.incoming_user_id JOIN users cu ON cu.id = h.created_by";
    }

    private LeadershipHandoverDto map(ResultSet rs, int rowNum) throws SQLException {
        return new LeadershipHandoverDto(
                rs.getObject("id", UUID.class),
                rs.getObject("club_id", UUID.class),
                rs.getString("club_name"),
                rs.getString("title"),
                rs.getString("notes"),
                rs.getString("responsibilities"),
                rs.getString("status"),
                rs.getObject("outgoing_user_id", UUID.class),
                rs.getString("outgoing_name"),
                rs.getObject("incoming_user_id", UUID.class),
                rs.getString("incoming_name"),
                rs.getObject("due_date", LocalDate.class),
                rs.getObject("created_by", UUID.class),
                rs.getString("created_by_name"),
                instant(rs.getTimestamp("created_at")),
                instant(rs.getTimestamp("updated_at")),
                instant(rs.getTimestamp("completed_at")));
    }

    private Instant instant(Timestamp value) {
        return value == null ? null : value.toInstant();
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
