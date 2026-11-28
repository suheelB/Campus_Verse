package com.campusverse.venues.service;

import com.campusverse.audit.service.AuditService;
import com.campusverse.clubs.domain.Club;
import com.campusverse.collaboration.service.CollaborationAccessService;
import com.campusverse.identity.domain.User;
import com.campusverse.venues.dto.VenueDto;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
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
public class VenueService {

    private final JdbcTemplate jdbc;
    private final CollaborationAccessService access;
    private final AuditService audit;

    public List<VenueDto> venues(UUID userId, UUID collegeId) {
        access.activeUser(userId, collegeId);
        String sql = "SELECT id, name, location, description, capacity, status, created_at " +
                "FROM venues WHERE college_id = ?";
        if (!access.isCollegeAdmin(userId, collegeId)) {
            sql += " AND status = 'ACTIVE'";
        }
        return jdbc.query(sql + " ORDER BY name ASC", this::mapVenue, collegeId);
    }

    @Transactional
    public VenueDto create(VenueDto.CreateRequest request, UUID actorId, UUID collegeId) {
        access.requireCollegeAdmin(actorId, collegeId);
        UUID id = jdbc.queryForObject(
                "INSERT INTO venues (college_id, name, location, description, capacity, created_by) " +
                        "VALUES (?, ?, ?, ?, ?, ?) RETURNING id",
                UUID.class, collegeId, request.name().trim(), trimToNull(request.location()),
                trimToNull(request.description()), request.capacity(), actorId);
        audit.record(collegeId, actorId, "VENUE_CREATE", "VENUE", id,
                Map.of("name", request.name().trim()));
        return venue(id, collegeId);
    }

    @Transactional
    public VenueDto updateStatus(UUID id, VenueDto.StatusRequest request, UUID actorId, UUID collegeId) {
        access.requireCollegeAdmin(actorId, collegeId);
        venue(id, collegeId);
        jdbc.update("UPDATE venues SET status = ? WHERE id = ? AND college_id = ?",
                request.status(), id, collegeId);
        audit.record(collegeId, actorId, "VENUE_STATUS_UPDATE", "VENUE", id,
                Map.of("status", request.status()));
        return venue(id, collegeId);
    }

    public List<VenueDto.BookingDto> bookings(UUID clubId, UUID userId, UUID collegeId) {
        Club club = access.clubInCollege(clubId, collegeId);
        access.requireClubManager(club, userId, collegeId);
        return jdbc.query(
                "SELECT b.id, b.venue_id, v.name AS venue_name, b.club_id, c.name AS club_name, " +
                        "b.requested_by, u.display_name AS requested_by_name, b.title, b.purpose, " +
                        "b.starts_at, b.ends_at, b.status, b.decision_note, d.display_name AS decided_by_name, " +
                        "b.decided_at, b.created_at FROM venue_bookings b " +
                        "JOIN venues v ON v.id = b.venue_id JOIN clubs c ON c.id = b.club_id " +
                        "JOIN users u ON u.id = b.requested_by LEFT JOIN users d ON d.id = b.decided_by " +
                        "WHERE b.college_id = ? AND b.club_id = ? ORDER BY b.starts_at DESC",
                this::mapBooking, collegeId, clubId);
    }

    @Transactional
    public VenueDto.BookingDto request(VenueDto.BookingRequest request, UUID actorId, UUID collegeId) {
        User actor = access.activeUser(actorId, collegeId);
        Club club = access.clubInCollege(request.clubId(), collegeId);
        access.requireClubManager(club, actorId, collegeId);
        VenueDto venue = venue(request.venueId(), collegeId);
        if (!"ACTIVE".equals(venue.status())) {
            throw new IllegalStateException("This venue is not available for booking");
        }
        requireWindow(request.startsAt(), request.endsAt());
        requireNoConflict(request.venueId(), request.startsAt(), request.endsAt(), null);

        UUID id = jdbc.queryForObject(
                "INSERT INTO venue_bookings (college_id, venue_id, club_id, requested_by, title, purpose, " +
                        "starts_at, ends_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?) RETURNING id",
                UUID.class, collegeId, request.venueId(), club.getId(), actor.getId(),
                request.title().trim(), trimToNull(request.purpose()),
                Timestamp.from(request.startsAt()), Timestamp.from(request.endsAt()));
        audit.record(collegeId, actorId, "VENUE_BOOKING_REQUEST", "VENUE_BOOKING", id,
                Map.of("venueId", request.venueId().toString(), "clubId", club.getId().toString()));
        return booking(id, collegeId);
    }

    @Transactional
    public VenueDto.BookingDto decide(UUID bookingId, VenueDto.DecisionRequest request,
                                      UUID actorId, UUID collegeId) {
        access.requireCollegeAdmin(actorId, collegeId);
        VenueDto.BookingDto booking = booking(bookingId, collegeId);
        if (!"PENDING".equals(booking.status())) {
            throw new IllegalStateException("This booking has already been decided");
        }
        if (request.approve()) {
            requireNoConflict(booking.venueId(), booking.startsAt(), booking.endsAt(), bookingId);
        }
        jdbc.update("UPDATE venue_bookings SET status = ?, decision_note = ?, decided_by = ?, " +
                        "decided_at = NOW() WHERE id = ? AND college_id = ?",
                request.approve() ? "APPROVED" : "REJECTED", trimToNull(request.note()),
                actorId, bookingId, collegeId);
        audit.record(collegeId, actorId, request.approve()
                        ? "VENUE_BOOKING_APPROVE" : "VENUE_BOOKING_REJECT",
                "VENUE_BOOKING", bookingId, Map.of("venueId", booking.venueId().toString()));
        return booking(bookingId, collegeId);
    }

    @Transactional
    public VenueDto.BookingDto cancel(UUID bookingId, UUID actorId, UUID collegeId) {
        VenueDto.BookingDto booking = booking(bookingId, collegeId);
        Club club = access.clubInCollege(booking.clubId(), collegeId);
        if (!booking.requestedById().equals(actorId)) {
            access.requireClubManager(club, actorId, collegeId);
        } else {
            access.activeUser(actorId, collegeId);
        }
        if (!"PENDING".equals(booking.status()) && !"APPROVED".equals(booking.status())) {
            throw new IllegalStateException("Only pending or approved bookings can be cancelled");
        }
        jdbc.update("UPDATE venue_bookings SET status = 'CANCELLED', decided_by = ?, decided_at = NOW() " +
                        "WHERE id = ? AND college_id = ?", actorId, bookingId, collegeId);
        audit.record(collegeId, actorId, "VENUE_BOOKING_CANCEL", "VENUE_BOOKING", bookingId,
                Map.of("venueId", booking.venueId().toString()));
        return booking(bookingId, collegeId);
    }

    private VenueDto venue(UUID id, UUID collegeId) {
        return jdbc.query("SELECT id, name, location, description, capacity, status, created_at " +
                        "FROM venues WHERE id = ? AND college_id = ?",
                this::mapVenue, id, collegeId).stream().findFirst()
                .orElseThrow(() -> new EntityNotFoundException("Venue not found"));
    }

    private VenueDto.BookingDto booking(UUID id, UUID collegeId) {
        return jdbc.query(
                "SELECT b.id, b.venue_id, v.name AS venue_name, b.club_id, c.name AS club_name, " +
                        "b.requested_by, u.display_name AS requested_by_name, b.title, b.purpose, " +
                        "b.starts_at, b.ends_at, b.status, b.decision_note, d.display_name AS decided_by_name, " +
                        "b.decided_at, b.created_at FROM venue_bookings b " +
                        "JOIN venues v ON v.id = b.venue_id JOIN clubs c ON c.id = b.club_id " +
                        "JOIN users u ON u.id = b.requested_by LEFT JOIN users d ON d.id = b.decided_by " +
                        "WHERE b.id = ? AND b.college_id = ?",
                this::mapBooking, id, collegeId).stream().findFirst()
                .orElseThrow(() -> new EntityNotFoundException("Venue booking not found"));
    }

    private void requireNoConflict(UUID venueId, Instant startsAt, Instant endsAt, UUID excludeId) {
        String sql = "SELECT COUNT(*) FROM venue_bookings WHERE venue_id = ? AND status = 'APPROVED' " +
                "AND starts_at < ? AND ends_at > ?";
        Long conflicts;
        if (excludeId == null) {
            conflicts = jdbc.queryForObject(sql, Long.class, venueId,
                    Timestamp.from(endsAt), Timestamp.from(startsAt));
        } else {
            conflicts = jdbc.queryForObject(sql + " AND id <> ?", Long.class, venueId,
                    Timestamp.from(endsAt), Timestamp.from(startsAt), excludeId);
        }
        if (conflicts != null && conflicts > 0) {
            throw new IllegalStateException("This venue is already booked during that time");
        }
    }

    private void requireWindow(Instant startsAt, Instant endsAt) {
        if (!endsAt.isAfter(startsAt)) {
            throw new IllegalArgumentException("The end time must be after the start time");
        }
    }

    private VenueDto mapVenue(ResultSet rs, int rowNum) throws SQLException {
        return new VenueDto(
                rs.getObject("id", UUID.class),
                rs.getString("name"),
                rs.getString("location"),
                rs.getString("description"),
                rs.getObject("capacity", Integer.class),
                rs.getString("status"),
                instant(rs.getTimestamp("created_at")));
    }

    private VenueDto.BookingDto mapBooking(ResultSet rs, int rowNum) throws SQLException {
        return new VenueDto.BookingDto(
                rs.getObject("id", UUID.class),
                rs.getObject("venue_id", UUID.class),
                rs.getString("venue_name"),
                rs.getObject("club_id", UUID.class),
                rs.getString("club_name"),
                rs.getObject("requested_by", UUID.class),
                rs.getString("requested_by_name"),
                rs.getString("title"),
                rs.getString("purpose"),
                instant(rs.getTimestamp("starts_at")),
                instant(rs.getTimestamp("ends_at")),
                rs.getString("status"),
                rs.getString("decision_note"),
                rs.getString("decided_by_name"),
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
