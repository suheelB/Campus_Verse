package com.campusverse.equipment.service;

import com.campusverse.audit.service.AuditService;
import com.campusverse.clubs.domain.Club;
import com.campusverse.collaboration.service.CollaborationAccessService;
import com.campusverse.equipment.dto.EquipmentDto;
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
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class EquipmentService {

    private final JdbcTemplate jdbc;
    private final CollaborationAccessService access;
    private final AuditService audit;

    public List<EquipmentDto> items(UUID userId, UUID collegeId) {
        access.activeUser(userId, collegeId);
        String sql = "SELECT e.id, e.club_id, c.name AS club_name, e.name, e.category, e.description, " +
                "e.total_quantity, e.status, e.created_at FROM equipment_items e " +
                "LEFT JOIN clubs c ON c.id = e.club_id WHERE e.college_id = ?";
        if (!access.isCollegeAdmin(userId, collegeId)) {
            sql += " AND e.status = 'ACTIVE'";
        }
        return jdbc.query(sql + " ORDER BY e.name ASC", this::mapItem, collegeId);
    }

    @Transactional
    public EquipmentDto create(EquipmentDto.CreateRequest request, UUID actorId, UUID collegeId) {
        User actor = access.activeUser(actorId, collegeId);
        Club club = null;
        if (request.clubId() == null) {
            access.requireCollegeAdmin(actorId, collegeId);
        } else {
            club = access.clubInCollege(request.clubId(), collegeId);
            access.requireClubManager(club, actorId, collegeId);
        }
        UUID id = jdbc.queryForObject(
                "INSERT INTO equipment_items (college_id, club_id, name, category, description, " +
                        "total_quantity, created_by) VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id",
                UUID.class, collegeId, club == null ? null : club.getId(), request.name().trim(),
                trimToNull(request.category()), trimToNull(request.description()),
                request.totalQuantity(), actor.getId());
        audit.record(collegeId, actorId, "EQUIPMENT_CREATE", "EQUIPMENT_ITEM", id,
                Map.of("name", request.name().trim(), "quantity", String.valueOf(request.totalQuantity())));
        return item(id, collegeId);
    }

    @Transactional
    public EquipmentDto updateStatus(UUID id, EquipmentDto.StatusRequest request,
                                     UUID actorId, UUID collegeId) {
        EquipmentDto item = item(id, collegeId);
        requireOwner(item, actorId, collegeId);
        jdbc.update("UPDATE equipment_items SET status = ? WHERE id = ? AND college_id = ?",
                request.status(), id, collegeId);
        audit.record(collegeId, actorId, "EQUIPMENT_STATUS_UPDATE", "EQUIPMENT_ITEM", id,
                Map.of("status", request.status()));
        return item(id, collegeId);
    }

    public List<EquipmentDto.BookingDto> bookings(UUID clubId, UUID userId, UUID collegeId) {
        Club club = access.clubInCollege(clubId, collegeId);
        access.requireClubManager(club, userId, collegeId);
        return jdbc.query(bookingQuery() + " WHERE b.college_id = ? AND b.club_id = ? " +
                        "ORDER BY b.starts_at DESC",
                this::mapBooking, collegeId, clubId);
    }

    @Transactional
    public EquipmentDto.BookingDto request(EquipmentDto.BookingRequest request,
                                           UUID actorId, UUID collegeId) {
        User actor = access.activeUser(actorId, collegeId);
        Club club = access.clubInCollege(request.clubId(), collegeId);
        access.requireClubManager(club, actorId, collegeId);
        EquipmentDto item = item(request.equipmentId(), collegeId);
        if (!"ACTIVE".equals(item.status())) {
            throw new IllegalStateException("This equipment is not available");
        }
        if (request.quantity() > item.totalQuantity()) {
            throw new IllegalArgumentException("Requested quantity exceeds available inventory");
        }
        requireWindow(request.startsAt(), request.endsAt());
        requireCapacity(item, request.quantity(), request.startsAt(), request.endsAt(), null);

        UUID id = jdbc.queryForObject(
                "INSERT INTO equipment_bookings (college_id, equipment_id, club_id, requested_by, " +
                        "quantity, purpose, starts_at, ends_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?) RETURNING id",
                UUID.class, collegeId, item.id(), club.getId(), actor.getId(), request.quantity(),
                trimToNull(request.purpose()), Timestamp.from(request.startsAt()),
                Timestamp.from(request.endsAt()));
        audit.record(collegeId, actorId, "EQUIPMENT_BOOKING_REQUEST", "EQUIPMENT_BOOKING", id,
                Map.of("equipmentId", item.id().toString(), "quantity", String.valueOf(request.quantity())));
        return booking(id, collegeId);
    }

    @Transactional
    public EquipmentDto.BookingDto decide(UUID bookingId, EquipmentDto.DecisionRequest request,
                                          UUID actorId, UUID collegeId) {
        EquipmentDto.BookingDto booking = booking(bookingId, collegeId);
        EquipmentDto item = item(booking.equipmentId(), collegeId);
        requireOwner(item, actorId, collegeId);
        if (!"PENDING".equals(booking.status())) {
            throw new IllegalStateException("This booking has already been decided");
        }
        if (request.approve()) {
            requireCapacity(item, booking.quantity(), booking.startsAt(), booking.endsAt(), bookingId);
        }
        jdbc.update("UPDATE equipment_bookings SET status = ?, decision_note = ?, decided_by = ?, " +
                        "decided_at = NOW() WHERE id = ? AND college_id = ?",
                request.approve() ? "APPROVED" : "REJECTED", trimToNull(request.note()),
                actorId, bookingId, collegeId);
        audit.record(collegeId, actorId, request.approve()
                        ? "EQUIPMENT_BOOKING_APPROVE" : "EQUIPMENT_BOOKING_REJECT",
                "EQUIPMENT_BOOKING", bookingId,
                Map.of("equipmentId", booking.equipmentId().toString()));
        return booking(bookingId, collegeId);
    }

    @Transactional
    public EquipmentDto.BookingDto cancel(UUID bookingId, UUID actorId, UUID collegeId) {
        EquipmentDto.BookingDto booking = booking(bookingId, collegeId);
        Club club = access.clubInCollege(booking.clubId(), collegeId);
        if (!booking.requestedById().equals(actorId)) {
            access.requireClubManager(club, actorId, collegeId);
        } else {
            access.activeUser(actorId, collegeId);
        }
        if (!"PENDING".equals(booking.status()) && !"APPROVED".equals(booking.status())) {
            throw new IllegalStateException("Only pending or approved bookings can be cancelled");
        }
        jdbc.update("UPDATE equipment_bookings SET status = 'CANCELLED', decided_by = ?, " +
                        "decided_at = NOW() WHERE id = ? AND college_id = ?",
                actorId, bookingId, collegeId);
        audit.record(collegeId, actorId, "EQUIPMENT_BOOKING_CANCEL", "EQUIPMENT_BOOKING", bookingId,
                Map.of("equipmentId", booking.equipmentId().toString()));
        return booking(bookingId, collegeId);
    }

    private void requireOwner(EquipmentDto item, UUID actorId, UUID collegeId) {
        if (item.clubId() == null) {
            access.requireCollegeAdmin(actorId, collegeId);
        } else {
            access.requireClubManager(access.clubInCollege(item.clubId(), collegeId), actorId, collegeId);
        }
    }

    private EquipmentDto item(UUID id, UUID collegeId) {
        return jdbc.query("SELECT e.id, e.club_id, c.name AS club_name, e.name, e.category, e.description, " +
                        "e.total_quantity, e.status, e.created_at FROM equipment_items e " +
                        "LEFT JOIN clubs c ON c.id = e.club_id WHERE e.id = ? AND e.college_id = ?",
                this::mapItem, id, collegeId).stream().findFirst()
                .orElseThrow(() -> new EntityNotFoundException("Equipment not found"));
    }

    private EquipmentDto.BookingDto booking(UUID id, UUID collegeId) {
        return jdbc.query(bookingQuery() + " WHERE b.id = ? AND b.college_id = ?",
                this::mapBooking, id, collegeId).stream().findFirst()
                .orElseThrow(() -> new EntityNotFoundException("Equipment booking not found"));
    }

    private String bookingQuery() {
        return "SELECT b.id, b.equipment_id, e.name AS equipment_name, b.club_id, c.name AS club_name, " +
                "b.requested_by, u.display_name AS requested_by_name, b.quantity, b.purpose, b.starts_at, " +
                "b.ends_at, b.status, b.decision_note, d.display_name AS decided_by_name, b.decided_at, " +
                "b.created_at FROM equipment_bookings b " +
                "JOIN equipment_items e ON e.id = b.equipment_id JOIN clubs c ON c.id = b.club_id " +
                "JOIN users u ON u.id = b.requested_by LEFT JOIN users d ON d.id = b.decided_by";
    }

    private void requireCapacity(EquipmentDto item, int quantity, Instant startsAt, Instant endsAt,
                                 UUID excludeId) {
        String sql = "SELECT COALESCE(SUM(quantity), 0) FROM equipment_bookings " +
                "WHERE equipment_id = ? AND status = 'APPROVED' AND starts_at < ? AND ends_at > ?";
        Object[] args;
        if (excludeId == null) {
            args = new Object[]{item.id(), Timestamp.from(endsAt), Timestamp.from(startsAt)};
        } else {
            sql += " AND id <> ?";
            args = new Object[]{item.id(), Timestamp.from(endsAt), Timestamp.from(startsAt), excludeId};
        }
        Long used = jdbc.queryForObject(sql, Long.class, args);
        if ((used == null ? 0 : used) + quantity > item.totalQuantity()) {
            throw new IllegalStateException("Not enough equipment is available during that time");
        }
    }

    private void requireWindow(Instant startsAt, Instant endsAt) {
        if (!endsAt.isAfter(startsAt)) {
            throw new IllegalArgumentException("The end time must be after the start time");
        }
    }

    private EquipmentDto mapItem(ResultSet rs, int rowNum) throws SQLException {
        return new EquipmentDto(
                rs.getObject("id", UUID.class),
                rs.getObject("club_id", UUID.class),
                rs.getString("club_name"),
                rs.getString("name"),
                rs.getString("category"),
                rs.getString("description"),
                rs.getInt("total_quantity"),
                rs.getString("status"),
                instant(rs.getTimestamp("created_at")));
    }

    private EquipmentDto.BookingDto mapBooking(ResultSet rs, int rowNum) throws SQLException {
        return new EquipmentDto.BookingDto(
                rs.getObject("id", UUID.class),
                rs.getObject("equipment_id", UUID.class),
                rs.getString("equipment_name"),
                rs.getObject("club_id", UUID.class),
                rs.getString("club_name"),
                rs.getObject("requested_by", UUID.class),
                rs.getString("requested_by_name"),
                rs.getInt("quantity"),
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
