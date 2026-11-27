package com.campusverse.events.service;

import com.campusverse.audit.service.AuditService;
import com.campusverse.collaboration.domain.ClubCollaboration;
import com.campusverse.collaboration.service.ClubCollaborationService;
import com.campusverse.collaboration.service.CollaborationAccessService;
import com.campusverse.events.domain.Event;
import com.campusverse.events.domain.EventFeedback;
import com.campusverse.events.domain.EventRegistration;
import com.campusverse.events.dto.EventFeedbackDto;
import com.campusverse.events.dto.EventFeedbackSummaryDto;
import com.campusverse.events.dto.SubmitFeedbackRequest;
import com.campusverse.events.repository.EventAttendanceRepository;
import com.campusverse.events.repository.EventFeedbackRepository;
import com.campusverse.events.repository.EventRegistrationRepository;
import com.campusverse.events.repository.EventRepository;
import com.campusverse.identity.domain.User;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional
public class EventFeedbackService {

    private static final Set<EventRegistration.Status> ATTENDEE_STATUSES =
            Set.of(EventRegistration.Status.REGISTERED, EventRegistration.Status.ATTENDED);

    private final EventFeedbackRepository feedbacks;
    private final EventRepository events;
    private final EventRegistrationRepository registrations;
    private final EventAttendanceRepository attendance;
    private final CollaborationAccessService access;
    private final ClubCollaborationService collaborations;
    private final AuditService audit;

    @Transactional(readOnly = true)
    public EventFeedbackSummaryDto summary(UUID eventId, UUID viewerId, UUID collegeId) {
        Event event = event(eventId, collegeId);
        User viewer = access.activeUser(viewerId, collegeId);
        boolean manager = canManage(event, viewerId, collegeId);
        if (event.getStatus() != Event.Status.PUBLISHED && event.getStatus() != Event.Status.COMPLETED
                && !manager) {
            throw new EntityNotFoundException("Event not found");
        }

        boolean ended = isEnded(event);
        boolean canSubmit = ended && isAttendee(eventId, viewerId) && event.getStatus() != Event.Status.CANCELLED;
        EventFeedback mine = feedbacks.findByEvent_IdAndUser_Id(eventId, viewerId).orElse(null);
        List<EventFeedback> all = manager
                ? feedbacks.findByEvent_IdOrderByCreatedAtDesc(eventId)
                : List.of();
        Double average = feedbacks.averageRating(eventId);
        double averageRating = average == null ? 0.0 : Math.round(average * 10.0) / 10.0;

        return new EventFeedbackSummaryDto(
                event.getId(),
                event.getTitle(),
                ended,
                canSubmit,
                mine == null ? null : toDto(mine),
                averageRating,
                feedbacks.countByEvent_Id(eventId),
                manager,
                all.stream().map(this::toDto).toList());
    }

    public EventFeedbackDto submit(UUID eventId, SubmitFeedbackRequest request,
                                   UUID actorId, UUID collegeId) {
        Event event = event(eventId, collegeId);
        User actor = access.activeUser(actorId, collegeId);
        if (event.getStatus() == Event.Status.CANCELLED) {
            throw new IllegalStateException("Feedback is not available for a cancelled event");
        }
        if (!isEnded(event)) {
            throw new IllegalStateException("Feedback opens after the event ends");
        }
        if (!isAttendee(eventId, actorId)) {
            throw new AccessDeniedException("Only registered attendees can leave feedback");
        }

        EventFeedback feedback = feedbacks.findByEvent_IdAndUser_Id(eventId, actorId)
                .orElseGet(() -> EventFeedback.builder().event(event).user(actor).build());
        feedback.setRating(request.rating());
        feedback.setComment(trimToNull(request.comment()));
        EventFeedback saved = feedbacks.save(feedback);

        audit.record(collegeId, actorId, "EVENT_FEEDBACK_SUBMIT", "EVENT_FEEDBACK", saved.getId(),
                Map.of("eventId", eventId.toString(), "rating", request.rating()));
        return toDto(saved);
    }

    private Event event(UUID eventId, UUID collegeId) {
        return events.findByIdAndCollegeId(eventId, collegeId)
                .orElseThrow(() -> new EntityNotFoundException("Event not found"));
    }

    private boolean canManage(Event event, UUID actorId, UUID collegeId) {
        return collaborations.canManage(ClubCollaboration.ResourceType.EVENT, event.getId(),
                event.getPrimaryClub(), actorId, collegeId);
    }

    private boolean isEnded(Event event) {
        return !event.getEndsAt().isAfter(Instant.now());
    }

    private boolean isAttendee(UUID eventId, UUID userId) {
        boolean registered = registrations.findByEventIdAndUserId(eventId, userId)
                .map(registration -> ATTENDEE_STATUSES.contains(registration.getStatus()))
                .orElse(false);
        return registered || attendance.findByEventIdAndUserId(eventId, userId).isPresent();
    }

    private EventFeedbackDto toDto(EventFeedback feedback) {
        return new EventFeedbackDto(
                feedback.getId(),
                feedback.getEvent().getId(),
                feedback.getUser().getId(),
                feedback.getUser().getDisplayName(),
                feedback.getRating(),
                feedback.getComment(),
                feedback.getCreatedAt(),
                feedback.getUpdatedAt());
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
