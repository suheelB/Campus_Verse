package com.campusverse.events.repository;

import com.campusverse.events.domain.Event;
import com.campusverse.events.domain.EventRegistration;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface EventRepository extends JpaRepository<Event, UUID> {

    Optional<Event> findByIdAndCollegeId(UUID id, UUID collegeId);

    /**
     * Serializes capacity changes for one event. Registration and cancellation both
     * take this row lock before counting seats or promoting a waitlisted student.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT e FROM Event e WHERE e.id = :id AND e.college.id = :collegeId")
    Optional<Event> findByIdAndCollegeIdForUpdate(@Param("id") UUID id, @Param("collegeId") UUID collegeId);

    @Query("""
        SELECT e FROM Event e
        WHERE e.college.id = :collegeId
          AND (:status IS NULL OR e.status = :status)
          AND (:upcoming IS NULL
               OR (:upcoming = true AND e.endsAt >= :now)
               OR (:upcoming = false AND e.endsAt < :now))
        ORDER BY e.startsAt ASC
    """)
    Page<Event> findEventsAllClubs(
            @Param("collegeId") UUID collegeId,
            @Param("status") Event.Status status,
            @Param("upcoming") Boolean upcoming,
            @Param("now") Instant now,
            Pageable pageable
    );

    @Query("""
        SELECT e FROM Event e
        WHERE e.college.id = :collegeId
          AND e.primaryClub.id = :clubId
          AND (:status IS NULL OR e.status = :status)
          AND (:upcoming IS NULL
               OR (:upcoming = true AND e.endsAt >= :now)
               OR (:upcoming = false AND e.endsAt < :now))
        ORDER BY e.startsAt ASC
    """)
    Page<Event> findEventsByClub(
            @Param("collegeId") UUID collegeId,
            @Param("clubId") UUID clubId,
            @Param("status") Event.Status status,
            @Param("upcoming") Boolean upcoming,
            @Param("now") Instant now,
            Pageable pageable
    );

    @Query("""
        SELECT e FROM Event e
        WHERE e.college.id = :collegeId
          AND (:status IS NULL OR e.status = :status)
          AND (LOWER(e.title) LIKE LOWER(CONCAT('%', :search, '%'))
               OR LOWER(e.description) LIKE LOWER(CONCAT('%', :search, '%')))
          AND (:upcoming IS NULL
               OR (:upcoming = true AND e.endsAt >= :now)
               OR (:upcoming = false AND e.endsAt < :now))
        ORDER BY e.startsAt ASC
    """)
    Page<Event> searchEventsAllClubs(
            @Param("collegeId") UUID collegeId,
            @Param("status") Event.Status status,
            @Param("search") String search,
            @Param("upcoming") Boolean upcoming,
            @Param("now") Instant now,
            Pageable pageable
    );

    @Query("""
        SELECT e FROM Event e
        WHERE e.college.id = :collegeId
          AND e.primaryClub.id = :clubId
          AND (:status IS NULL OR e.status = :status)
          AND (LOWER(e.title) LIKE LOWER(CONCAT('%', :search, '%'))
               OR LOWER(e.description) LIKE LOWER(CONCAT('%', :search, '%')))
          AND (:upcoming IS NULL
               OR (:upcoming = true AND e.endsAt >= :now)
               OR (:upcoming = false AND e.endsAt < :now))
        ORDER BY e.startsAt ASC
    """)
    Page<Event> searchEventsByClub(
            @Param("collegeId") UUID collegeId,
            @Param("clubId") UUID clubId,
            @Param("status") Event.Status status,
            @Param("search") String search,
            @Param("upcoming") Boolean upcoming,
            @Param("now") Instant now,
            Pageable pageable
    );

    Page<Event> findByPrimaryClubIdOrderByStartsAtDesc(UUID primaryClubId, Pageable pageable);

    @Query("""
        SELECT e FROM Event e
        WHERE e.college.id = :collegeId
          AND e.status = :status
          AND e.startsAt < :to
          AND e.endsAt >= :from
        ORDER BY e.startsAt ASC
    """)
    List<Event> findCalendarAll(
            @Param("collegeId") UUID collegeId,
            @Param("status") Event.Status status,
            @Param("from") Instant from,
            @Param("to") Instant to);

    @Query("""
        SELECT e FROM Event e
        WHERE e.college.id = :collegeId
          AND e.status = :status
          AND e.startsAt < :to
          AND e.endsAt >= :from
          AND e.primaryClub.id IN :clubIds
        ORDER BY e.startsAt ASC
    """)
    List<Event> findCalendarForClubs(
            @Param("collegeId") UUID collegeId,
            @Param("status") Event.Status status,
            @Param("clubIds") Collection<UUID> clubIds,
            @Param("from") Instant from,
            @Param("to") Instant to);

    @Query("""
        SELECT DISTINCT e FROM Event e
        WHERE e.college.id = :collegeId
          AND e.status = :status
          AND e.startsAt < :to
          AND e.endsAt >= :from
          AND EXISTS (SELECT r FROM EventRegistration r
                      WHERE r.event = e AND r.user.id = :userId AND r.status IN :statuses)
        ORDER BY e.startsAt ASC
    """)
    List<Event> findCalendarForRegistrations(
            @Param("collegeId") UUID collegeId,
            @Param("status") Event.Status status,
            @Param("userId") UUID userId,
            @Param("statuses") Collection<EventRegistration.Status> statuses,
            @Param("from") Instant from,
            @Param("to") Instant to);
}
