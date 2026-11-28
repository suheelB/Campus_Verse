package com.campusverse.memories.service;

import com.campusverse.audit.service.AuditService;
import com.campusverse.clubs.domain.Club;
import com.campusverse.collaboration.service.CollaborationAccessService;
import com.campusverse.identity.domain.User;
import com.campusverse.memories.dto.ClubMemoryDto;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.AccessDeniedException;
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
public class ClubMemoryService {

    private final JdbcTemplate jdbc;
    private final CollaborationAccessService access;
    private final AuditService audit;

    public List<ClubMemoryDto> list(UUID clubId, UUID userId, UUID collegeId) {
        Club club = access.clubInCollege(clubId, collegeId);
        User user = access.activeUser(userId, collegeId);
        boolean admin = access.isCollegeAdmin(userId, collegeId);
        if (!admin && !access.isClubMember(club, user)) {
            throw new AccessDeniedException("Active club membership is required");
        }
        boolean manager = admin || access.isClubManager(club, userId, collegeId);
        return jdbc.query(
                "SELECT m.id, m.club_id, c.name AS club_name, m.title, m.description, m.media_url, " +
                        "m.occurred_on, m.created_by, u.display_name AS created_by_name, m.created_at " +
                        "FROM club_memories m JOIN clubs c ON c.id = m.club_id " +
                        "JOIN users u ON u.id = m.created_by " +
                        "WHERE m.club_id = ? AND m.college_id = ? " +
                        "ORDER BY m.occurred_on DESC NULLS LAST, m.created_at DESC",
                (rs, rowNum) -> map(rs, manager), clubId, collegeId);
    }

    @Transactional
    public ClubMemoryDto create(ClubMemoryDto.CreateRequest request, UUID actorId, UUID collegeId) {
        User actor = access.activeUser(actorId, collegeId);
        Club club = access.clubInCollege(request.clubId(), collegeId);
        access.requireClubManager(club, actorId, collegeId);
        UUID id = jdbc.queryForObject(
                "INSERT INTO club_memories (college_id, club_id, title, description, media_url, " +
                        "occurred_on, created_by) VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id",
                UUID.class, collegeId, club.getId(), request.title().trim(),
                trimToNull(request.description()), trimToNull(request.mediaUrl()),
                request.occurredOn(), actor.getId());
        audit.record(collegeId, actorId, "MEMORY_CREATE", "CLUB_MEMORY", id,
                Map.of("clubId", club.getId().toString(), "title", request.title().trim()));
        return one(id, club, true);
    }

    @Transactional
    public void delete(UUID memoryId, UUID actorId, UUID collegeId) {
        ClubMemoryDto memory = one(memoryId, collegeId);
        access.requireClubManager(access.clubInCollege(memory.clubId(), collegeId), actorId, collegeId);
        jdbc.update("DELETE FROM club_memories WHERE id = ? AND college_id = ?", memoryId, collegeId);
        audit.record(collegeId, actorId, "MEMORY_DELETE", "CLUB_MEMORY", memoryId,
                Map.of("clubId", memory.clubId().toString(), "title", memory.title()));
    }

    private ClubMemoryDto one(UUID id, UUID collegeId) {
        ClubMemoryDto dto = jdbc.query(
                "SELECT m.id, m.club_id, c.name AS club_name, m.title, m.description, m.media_url, " +
                        "m.occurred_on, m.created_by, u.display_name AS created_by_name, m.created_at " +
                        "FROM club_memories m JOIN clubs c ON c.id = m.club_id " +
                        "JOIN users u ON u.id = m.created_by WHERE m.id = ? AND m.college_id = ?",
                (rs, rowNum) -> map(rs, false), id, collegeId).stream().findFirst()
                .orElseThrow(() -> new EntityNotFoundException("Club memory not found"));
        return dto;
    }

    private ClubMemoryDto one(UUID id, Club club, boolean manager) {
        return jdbc.query(
                "SELECT m.id, m.club_id, c.name AS club_name, m.title, m.description, m.media_url, " +
                        "m.occurred_on, m.created_by, u.display_name AS created_by_name, m.created_at " +
                        "FROM club_memories m JOIN clubs c ON c.id = m.club_id " +
                        "JOIN users u ON u.id = m.created_by WHERE m.id = ? AND m.club_id = ?",
                (rs, rowNum) -> map(rs, manager), id, club.getId()).stream().findFirst()
                .orElseThrow(() -> new EntityNotFoundException("Club memory not found"));
    }

    private ClubMemoryDto map(ResultSet rs, boolean canManage) throws SQLException {
        return new ClubMemoryDto(
                rs.getObject("id", UUID.class),
                rs.getObject("club_id", UUID.class),
                rs.getString("club_name"),
                rs.getString("title"),
                rs.getString("description"),
                rs.getString("media_url"),
                rs.getObject("occurred_on", LocalDate.class),
                rs.getObject("created_by", UUID.class),
                rs.getString("created_by_name"),
                instant(rs.getTimestamp("created_at")),
                canManage);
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
