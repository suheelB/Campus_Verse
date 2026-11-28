package com.campusverse.mentorship.service;

import com.campusverse.audit.service.AuditService;
import com.campusverse.collaboration.service.CollaborationAccessService;
import com.campusverse.identity.domain.User;
import com.campusverse.mentorship.dto.MentorshipOfferDto;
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
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class MentorshipService {

    private final JdbcTemplate jdbc;
    private final CollaborationAccessService access;
    private final AuditService audit;

    public List<MentorshipOfferDto> offers(UUID userId, UUID collegeId) {
        access.activeUser(userId, collegeId);
        return jdbc.query(offerQuery() + " WHERE o.college_id = ? AND (o.status = 'OPEN' OR o.mentor_id = ?) " +
                        "ORDER BY o.status ASC, o.created_at DESC",
                (rs, rowNum) -> mapOffer(rs, userId), collegeId, userId);
    }

    @Transactional
    public MentorshipOfferDto createOffer(MentorshipOfferDto.CreateRequest request,
                                          UUID actorId, UUID collegeId) {
        User actor = access.activeUser(actorId, collegeId);
        Long open = jdbc.queryForObject(
                "SELECT COUNT(*) FROM mentorship_offers WHERE mentor_id = ? AND status = 'OPEN'",
                Long.class, actorId);
        if (open != null && open > 0) {
            throw new IllegalStateException("You already have an open mentorship offer");
        }
        UUID id = jdbc.queryForObject(
                "INSERT INTO mentorship_offers (college_id, mentor_id, expertise, bio, capacity) " +
                        "VALUES (?, ?, ?, ?, ?) RETURNING id",
                UUID.class, collegeId, actor.getId(), request.expertise().trim(),
                trimToNull(request.bio()), request.capacity() == null ? 3 : request.capacity());
        audit.record(collegeId, actorId, "MENTORSHIP_OFFER_CREATE", "MENTORSHIP_OFFER", id,
                Map.of("expertise", request.expertise().trim()));
        return offer(id, collegeId, actorId);
    }

    @Transactional
    public MentorshipOfferDto updateOffer(UUID id, MentorshipOfferDto.UpdateRequest request,
                                          UUID actorId, UUID collegeId) {
        MentorshipOfferDto existing = offer(id, collegeId, actorId);
        if (!existing.mentorId().equals(actorId)) {
            throw new AccessDeniedException("Only the mentor can update this offer");
        }
        jdbc.update("UPDATE mentorship_offers SET expertise = ?, bio = ?, capacity = ?, status = ?, " +
                        "updated_at = NOW() WHERE id = ? AND college_id = ?",
                request.expertise() == null || request.expertise().isBlank()
                        ? existing.expertise() : request.expertise().trim(),
                request.bio() == null ? existing.bio() : trimToNull(request.bio()),
                request.capacity() == null ? existing.capacity() : request.capacity(),
                request.status() == null ? existing.status() : request.status(),
                id, collegeId);
        audit.record(collegeId, actorId, "MENTORSHIP_OFFER_UPDATE", "MENTORSHIP_OFFER", id,
                Map.of("status", request.status() == null ? existing.status() : request.status()));
        return offer(id, collegeId, actorId);
    }

    @Transactional
    public MentorshipOfferDto.RequestDto request(UUID offerId, MentorshipOfferDto.RequestCreate request,
                                                  UUID actorId, UUID collegeId) {
        User actor = access.activeUser(actorId, collegeId);
        MentorshipOfferDto offer = offer(offerId, collegeId, actorId);
        if (offer.mentorId().equals(actorId)) {
            throw new IllegalArgumentException("You cannot request mentorship from your own offer");
        }
        if (!"OPEN".equals(offer.status())) {
            throw new IllegalStateException("This mentorship offer is closed");
        }
        if (offer.acceptedCount() >= offer.capacity()) {
            throw new IllegalStateException("This mentor is at capacity");
        }
        Long existing = jdbc.queryForObject(
                "SELECT COUNT(*) FROM mentorship_requests WHERE offer_id = ? AND mentee_id = ?",
                Long.class, offerId, actorId);
        if (existing != null && existing > 0) {
            throw new IllegalStateException("You have already requested this mentorship offer");
        }
        UUID id = jdbc.queryForObject(
                "INSERT INTO mentorship_requests (college_id, offer_id, mentee_id, message) " +
                        "VALUES (?, ?, ?, ?) RETURNING id",
                UUID.class, collegeId, offerId, actor.getId(),
                trimToNull(request == null ? null : request.message()));
        audit.record(collegeId, actorId, "MENTORSHIP_REQUEST", "MENTORSHIP_REQUEST", id,
                Map.of("offerId", offerId.toString()));
        return request(id, collegeId);
    }

    public List<MentorshipOfferDto.RequestDto> requests(UUID userId, UUID collegeId) {
        access.activeUser(userId, collegeId);
        return jdbc.query(requestQuery() + " WHERE r.college_id = ? AND (r.mentee_id = ? OR o.mentor_id = ?) " +
                        "ORDER BY r.created_at DESC",
                this::mapRequest, collegeId, userId, userId);
    }

    @Transactional
    public MentorshipOfferDto.RequestDto decide(UUID requestId, MentorshipOfferDto.DecisionRequest request,
                                                 UUID actorId, UUID collegeId) {
        MentorshipOfferDto.RequestDto existing = request(requestId, collegeId);
        MentorshipOfferDto offer = offer(existing.offerId(), collegeId, actorId);
        if (!offer.mentorId().equals(actorId)) {
            throw new AccessDeniedException("Only the mentor can decide this request");
        }
        if (!"PENDING".equals(existing.status())) {
            throw new IllegalStateException("This mentorship request has already been decided");
        }
        if (request.approve() && offer.acceptedCount() >= offer.capacity()) {
            throw new IllegalStateException("This mentor is at capacity");
        }
        jdbc.update("UPDATE mentorship_requests SET status = ?, decided_at = NOW() " +
                        "WHERE id = ? AND college_id = ?",
                request.approve() ? "ACCEPTED" : "DECLINED", requestId, collegeId);
        audit.record(collegeId, actorId, request.approve()
                        ? "MENTORSHIP_ACCEPT" : "MENTORSHIP_DECLINE",
                "MENTORSHIP_REQUEST", requestId, Map.of("offerId", existing.offerId().toString()));
        return request(requestId, collegeId);
    }

    @Transactional
    public MentorshipOfferDto.RequestDto cancel(UUID requestId, UUID actorId, UUID collegeId) {
        MentorshipOfferDto.RequestDto existing = request(requestId, collegeId);
        if (!existing.menteeId().equals(actorId)) {
            throw new AccessDeniedException("Only the mentee can cancel this request");
        }
        if (!"PENDING".equals(existing.status())) {
            throw new IllegalStateException("Only pending mentorship requests can be cancelled");
        }
        jdbc.update("UPDATE mentorship_requests SET status = 'CANCELLED', decided_at = NOW() " +
                        "WHERE id = ? AND college_id = ?", requestId, collegeId);
        audit.record(collegeId, actorId, "MENTORSHIP_CANCEL", "MENTORSHIP_REQUEST", requestId,
                Map.of("offerId", existing.offerId().toString()));
        return request(requestId, collegeId);
    }

    private MentorshipOfferDto offer(UUID id, UUID collegeId, UUID viewerId) {
        return jdbc.query(offerQuery() + " WHERE o.id = ? AND o.college_id = ?",
                (rs, rowNum) -> mapOffer(rs, viewerId), id, collegeId).stream().findFirst()
                .orElseThrow(() -> new EntityNotFoundException("Mentorship offer not found"));
    }

    private MentorshipOfferDto.RequestDto request(UUID id, UUID collegeId) {
        return jdbc.query(requestQuery() + " WHERE r.id = ? AND r.college_id = ?",
                this::mapRequest, id, collegeId).stream().findFirst()
                .orElseThrow(() -> new EntityNotFoundException("Mentorship request not found"));
    }

    private String offerQuery() {
        return "SELECT o.id, o.mentor_id, u.display_name AS mentor_name, o.expertise, o.bio, o.capacity, " +
                "o.status, (SELECT COUNT(*) FROM mentorship_requests r WHERE r.offer_id = o.id) AS request_count, " +
                "(SELECT COUNT(*) FROM mentorship_requests r WHERE r.offer_id = o.id AND r.status = 'ACCEPTED') " +
                "AS accepted_count, o.created_at, o.updated_at FROM mentorship_offers o " +
                "JOIN users u ON u.id = o.mentor_id";
    }

    private String requestQuery() {
        return "SELECT r.id, r.offer_id, o.expertise, o.mentor_id, m.display_name AS mentor_name, " +
                "r.mentee_id, u.display_name AS mentee_name, r.message, r.status, r.decided_at, r.created_at " +
                "FROM mentorship_requests r JOIN mentorship_offers o ON o.id = r.offer_id " +
                "JOIN users m ON m.id = o.mentor_id JOIN users u ON u.id = r.mentee_id";
    }

    private MentorshipOfferDto mapOffer(ResultSet rs, UUID viewerId) throws SQLException {
        return new MentorshipOfferDto(
                rs.getObject("id", UUID.class),
                rs.getObject("mentor_id", UUID.class),
                rs.getString("mentor_name"),
                rs.getString("expertise"),
                rs.getString("bio"),
                rs.getInt("capacity"),
                rs.getString("status"),
                rs.getLong("request_count"),
                rs.getLong("accepted_count"),
                viewerId != null && viewerId.equals(rs.getObject("mentor_id", UUID.class)),
                instant(rs.getTimestamp("created_at")),
                instant(rs.getTimestamp("updated_at")));
    }

    private MentorshipOfferDto.RequestDto mapRequest(ResultSet rs, int rowNum) throws SQLException {
        return new MentorshipOfferDto.RequestDto(
                rs.getObject("id", UUID.class),
                rs.getObject("offer_id", UUID.class),
                rs.getString("expertise"),
                rs.getObject("mentor_id", UUID.class),
                rs.getString("mentor_name"),
                rs.getObject("mentee_id", UUID.class),
                rs.getString("mentee_name"),
                rs.getString("message"),
                rs.getString("status"),
                instant(rs.getTimestamp("decided_at")),
                instant(rs.getTimestamp("created_at")));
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
