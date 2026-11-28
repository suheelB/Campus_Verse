package com.campusverse.sponsors.service;

import com.campusverse.audit.service.AuditService;
import com.campusverse.clubs.domain.Club;
import com.campusverse.collaboration.service.CollaborationAccessService;
import com.campusverse.identity.domain.User;
import com.campusverse.sponsors.dto.SponsorDto;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class SponsorService {

    private final JdbcTemplate jdbc;
    private final CollaborationAccessService access;
    private final AuditService audit;

    public List<SponsorDto> list(UUID clubId, UUID userId, UUID collegeId) {
        Club club = access.clubInCollege(clubId, collegeId);
        access.requireClubManager(club, userId, collegeId);
        return jdbc.query(baseQuery() + " WHERE s.club_id = ? AND s.college_id = ? " +
                        "ORDER BY s.created_at DESC",
                this::map, clubId, collegeId);
    }

    @Transactional
    public SponsorDto create(SponsorDto.CreateRequest request, UUID actorId, UUID collegeId) {
        User actor = access.activeUser(actorId, collegeId);
        Club club = access.clubInCollege(request.clubId(), collegeId);
        access.requireClubManager(club, actorId, collegeId);
        UUID id = jdbc.queryForObject(
                "INSERT INTO sponsors (college_id, club_id, name, contact_name, contact_email, tier, " +
                        "amount_committed, status, notes, created_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) " +
                        "RETURNING id",
                UUID.class, collegeId, club.getId(), request.name().trim(),
                trimToNull(request.contactName()), trimToNull(request.contactEmail()),
                trimToNull(request.tier()),
                request.amountCommitted() == null ? BigDecimal.ZERO : request.amountCommitted(),
                request.status() == null ? "PROSPECT" : request.status(),
                trimToNull(request.notes()), actor.getId());
        audit.record(collegeId, actorId, "SPONSOR_CREATE", "SPONSOR", id,
                Map.of("clubId", club.getId().toString(), "name", request.name().trim()));
        return one(id, collegeId);
    }

    @Transactional
    public SponsorDto update(UUID id, SponsorDto.UpdateRequest request, UUID actorId, UUID collegeId) {
        SponsorDto existing = one(id, collegeId);
        Club club = access.clubInCollege(existing.clubId(), collegeId);
        access.requireClubManager(club, actorId, collegeId);
        jdbc.update("UPDATE sponsors SET name = ?, contact_name = ?, contact_email = ?, tier = ?, " +
                        "amount_committed = ?, status = ?, notes = ?, updated_at = NOW() " +
                        "WHERE id = ? AND college_id = ?",
                request.name() == null || request.name().isBlank() ? existing.name() : request.name().trim(),
                request.contactName() == null ? existing.contactName() : trimToNull(request.contactName()),
                request.contactEmail() == null ? existing.contactEmail() : trimToNull(request.contactEmail()),
                request.tier() == null ? existing.tier() : trimToNull(request.tier()),
                request.amountCommitted() == null ? existing.amountCommitted() : request.amountCommitted(),
                request.status() == null ? existing.status() : request.status(),
                request.notes() == null ? existing.notes() : trimToNull(request.notes()),
                id, collegeId);
        audit.record(collegeId, actorId, "SPONSOR_UPDATE", "SPONSOR", id,
                Map.of("clubId", existing.clubId().toString()));
        return one(id, collegeId);
    }

    @Transactional
    public void delete(UUID id, UUID actorId, UUID collegeId) {
        SponsorDto existing = one(id, collegeId);
        Club club = access.clubInCollege(existing.clubId(), collegeId);
        access.requireClubManager(club, actorId, collegeId);
        jdbc.update("DELETE FROM sponsors WHERE id = ? AND college_id = ?", id, collegeId);
        audit.record(collegeId, actorId, "SPONSOR_DELETE", "SPONSOR", id,
                Map.of("clubId", existing.clubId().toString(), "name", existing.name()));
    }

    private SponsorDto one(UUID id, UUID collegeId) {
        return jdbc.query(baseQuery() + " WHERE s.id = ? AND s.college_id = ?",
                this::map, id, collegeId).stream().findFirst()
                .orElseThrow(() -> new EntityNotFoundException("Sponsor not found"));
    }

    private String baseQuery() {
        return "SELECT s.id, s.club_id, c.name AS club_name, s.name, s.contact_name, s.contact_email, " +
                "s.tier, s.amount_committed, s.status, s.notes, s.created_by, u.display_name AS created_by_name, " +
                "s.created_at, s.updated_at FROM sponsors s JOIN clubs c ON c.id = s.club_id " +
                "JOIN users u ON u.id = s.created_by";
    }

    private SponsorDto map(ResultSet rs, int rowNum) throws SQLException {
        return new SponsorDto(
                rs.getObject("id", UUID.class),
                rs.getObject("club_id", UUID.class),
                rs.getString("club_name"),
                rs.getString("name"),
                rs.getString("contact_name"),
                rs.getString("contact_email"),
                rs.getString("tier"),
                rs.getBigDecimal("amount_committed"),
                rs.getString("status"),
                rs.getString("notes"),
                rs.getObject("created_by", UUID.class),
                rs.getString("created_by_name"),
                instant(rs.getTimestamp("created_at")),
                instant(rs.getTimestamp("updated_at")));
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
