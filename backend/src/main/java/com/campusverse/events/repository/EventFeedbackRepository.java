package com.campusverse.events.repository;

import com.campusverse.events.domain.EventFeedback;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface EventFeedbackRepository extends JpaRepository<EventFeedback, UUID> {

    Optional<EventFeedback> findByEvent_IdAndUser_Id(UUID eventId, UUID userId);

    List<EventFeedback> findByEvent_IdOrderByCreatedAtDesc(UUID eventId);

    long countByEvent_Id(UUID eventId);

    @Query("SELECT AVG(f.rating) FROM EventFeedback f WHERE f.event.id = :eventId")
    Double averageRating(@Param("eventId") UUID eventId);
}
