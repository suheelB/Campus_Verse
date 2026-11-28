package com.campusverse.certificates.service;

import com.campusverse.audit.service.AuditService;
import com.campusverse.certificates.dto.CertificateDto;
import com.campusverse.clubs.domain.Club;
import com.campusverse.collaboration.service.CollaborationAccessService;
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
import java.time.Year;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class CertificateService {

    private final JdbcTemplate jdbc;
    private final CollaborationAccessService access;
    private final AuditService audit;

    public List<CertificateDto> mine(UUID userId, UUID collegeId) {
        access.activeUser(userId, collegeId);
        return list("c.college_id = ? AND c.recipient_id = ?", collegeId, userId);
    }

    public List<CertificateDto> club(UUID clubId, UUID userId, UUID collegeId) {
        Club club = access.clubInCollege(clubId, collegeId);
        access.requireClubManager(club, userId, collegeId);
        return list("c.college_id = ? AND c.club_id = ?", collegeId, clubId);
    }

    @Transactional
    public CertificateDto issue(CertificateDto.IssueRequest request, UUID actorId, UUID collegeId) {
        User actor = access.activeUser(actorId, collegeId);
        User recipient = access.activeUser(request.recipientId(), collegeId);
        Club club = null;
        if (request.clubId() == null) {
            access.requireCollegeAdmin(actorId, collegeId);
        } else {
            club = access.clubInCollege(request.clubId(), collegeId);
            access.requireClubManager(club, actorId, collegeId);
            if (!access.isClubMember(club, recipient)) {
                throw new IllegalArgumentException("Certificates can only be issued to active club members");
            }
        }

        String number = "CERT-" + Year.now() + "-" + UUID.randomUUID().toString()
                .substring(0, 8).toUpperCase(Locale.ROOT);
        UUID id = jdbc.queryForObject(
                "INSERT INTO certificates (college_id, club_id, recipient_id, title, description, " +
                        "certificate_number, issued_by) VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id",
                UUID.class,
                collegeId,
                club == null ? null : club.getId(),
                recipient.getId(),
                request.title().trim(),
                trimToNull(request.description()),
                number,
                actor.getId());
        audit.record(collegeId, actorId, "CERTIFICATE_ISSUE", "CERTIFICATE", id,
                Map.of("recipientId", recipient.getId().toString(), "number", number));
        return one(id, collegeId);
    }

    @Transactional
    public CertificateDto revoke(UUID certificateId, CertificateDto.RevokeRequest request,
                                 UUID actorId, UUID collegeId) {
        CertificateDto certificate = one(certificateId, collegeId);
        if (certificate.clubId() == null) {
            access.requireCollegeAdmin(actorId, collegeId);
        } else {
            Club club = access.clubInCollege(certificate.clubId(), collegeId);
            access.requireClubManager(club, actorId, collegeId);
        }
        if (certificate.revokedAt() != null) {
            throw new IllegalStateException("This certificate is already revoked");
        }
        jdbc.update("UPDATE certificates SET revoked_at = NOW(), revoked_by = ?, revocation_reason = ? " +
                        "WHERE id = ? AND college_id = ?",
                actorId, trimToNull(request.reason()), certificateId, collegeId);
        audit.record(collegeId, actorId, "CERTIFICATE_REVOKE", "CERTIFICATE", certificateId,
                Map.of("number", certificate.certificateNumber()));
        return one(certificateId, collegeId);
    }

    private List<CertificateDto> list(String where, Object... args) {
        return jdbc.query(baseQuery() + " WHERE " + where + " ORDER BY c.issued_at DESC",
                this::map, args);
    }

    private CertificateDto one(UUID id, UUID collegeId) {
        List<CertificateDto> result = jdbc.query(baseQuery() + " WHERE c.id = ? AND c.college_id = ?",
                this::map, id, collegeId);
        if (result.isEmpty()) {
            throw new EntityNotFoundException("Certificate not found");
        }
        return result.get(0);
    }

    private String baseQuery() {
        return "SELECT c.id, c.club_id, cl.name AS club_name, c.recipient_id, " +
                "u.display_name AS recipient_name, u.email AS recipient_email, c.title, c.description, " +
                "c.certificate_number, i.display_name AS issued_by_name, c.issued_at, c.revoked_at, " +
                "c.revocation_reason FROM certificates c " +
                "LEFT JOIN clubs cl ON cl.id = c.club_id " +
                "JOIN users u ON u.id = c.recipient_id " +
                "JOIN users i ON i.id = c.issued_by";
    }

    private CertificateDto map(ResultSet rs, int rowNum) throws SQLException {
        return new CertificateDto(
                rs.getObject("id", UUID.class),
                rs.getObject("club_id", UUID.class),
                rs.getString("club_name"),
                rs.getObject("recipient_id", UUID.class),
                rs.getString("recipient_name"),
                rs.getString("recipient_email"),
                rs.getString("title"),
                rs.getString("description"),
                rs.getString("certificate_number"),
                rs.getString("issued_by_name"),
                instant(rs.getTimestamp("issued_at")),
                instant(rs.getTimestamp("revoked_at")),
                rs.getString("revocation_reason"));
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
