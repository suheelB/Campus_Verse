package com.campusverse.events.repository;

import com.campusverse.events.domain.EventAttendance;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface EventAttendanceRepository extends JpaRepository<EventAttendance, UUID> {

    Optional<EventAttendance> findByEventIdAndUserId(UUID eventId, UUID userId);

    List<EventAttendance> findByEventIdOrderByCheckedInAtDesc(UUID eventId);

    long countByEventId(UUID eventId);

    @Query("SELECT a FROM EventAttendance a JOIN FETCH a.event e JOIN FETCH e.primaryClub " +
            "WHERE a.user.id = :userId AND e.college.id = :collegeId ORDER BY a.checkedInAt DESC")
    List<EventAttendance> findVerifiedForUser(@Param("userId") UUID userId,
                                              @Param("collegeId") UUID collegeId);
}
