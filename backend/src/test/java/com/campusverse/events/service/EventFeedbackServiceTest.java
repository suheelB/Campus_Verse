package com.campusverse.events.service;

import com.campusverse.audit.service.AuditService;
import com.campusverse.clubs.domain.Club;
import com.campusverse.collaboration.service.ClubCollaborationService;
import com.campusverse.collaboration.service.CollaborationAccessService;
import com.campusverse.colleges.domain.College;
import com.campusverse.events.domain.Event;
import com.campusverse.events.domain.EventFeedback;
import com.campusverse.events.domain.EventRegistration;
import com.campusverse.events.dto.SubmitFeedbackRequest;
import com.campusverse.events.repository.EventAttendanceRepository;
import com.campusverse.events.repository.EventFeedbackRepository;
import com.campusverse.events.repository.EventRegistrationRepository;
import com.campusverse.events.repository.EventRepository;
import com.campusverse.identity.domain.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class EventFeedbackServiceTest {

    @Mock EventFeedbackRepository feedbacks;
    @Mock EventRepository events;
    @Mock EventRegistrationRepository registrations;
    @Mock EventAttendanceRepository attendance;
    @Mock CollaborationAccessService access;
    @Mock ClubCollaborationService collaborations;
    @Mock AuditService audit;

    EventFeedbackService service;
    UUID collegeId = UUID.randomUUID();
    UUID eventId = UUID.randomUUID();
    UUID userId = UUID.randomUUID();
    College college;
    Club club;
    User student;
    Event event;
    EventRegistration registration;

    @BeforeEach
    void setUp() {
        service = new EventFeedbackService(feedbacks, events, registrations, attendance,
                access, collaborations, audit);
        college = College.builder().id(collegeId).name("Demo College").build();
        club = Club.builder().id(UUID.randomUUID()).name("Coding Club").college(college).build();
        student = User.builder().id(userId).collegeId(collegeId).status(User.Status.ACTIVE)
                .displayName("Sam Student").email("sam@test.edu").build();
        event = Event.builder()
                .id(eventId)
                .college(college)
                .primaryClub(club)
                .title("Hackathon")
                .status(Event.Status.PUBLISHED)
                .startsAt(Instant.now().minus(2, ChronoUnit.DAYS))
                .endsAt(Instant.now().minus(1, ChronoUnit.DAYS))
                .createdBy(student)
                .build();
        registration = EventRegistration.builder()
                .id(UUID.randomUUID())
                .event(event)
                .user(student)
                .status(EventRegistration.Status.ATTENDED)
                .build();
    }

    @Test
    void attendeeCanSubmitFeedbackAfterEventEnds() {
        when(events.findByIdAndCollegeId(eventId, collegeId)).thenReturn(Optional.of(event));
        when(access.activeUser(userId, collegeId)).thenReturn(student);
        when(registrations.findByEventIdAndUserId(eventId, userId)).thenReturn(Optional.of(registration));
        when(feedbacks.findByEvent_IdAndUser_Id(eventId, userId)).thenReturn(Optional.empty());
        when(feedbacks.save(any(EventFeedback.class))).thenAnswer(invocation -> {
            EventFeedback saved = invocation.getArgument(0);
            saved.setId(UUID.randomUUID());
            return saved;
        });

        var dto = service.submit(eventId, new SubmitFeedbackRequest(5, "Great event"), userId, collegeId);

        assertEquals(5, dto.rating());
        assertEquals("Great event", dto.comment());
        verify(audit).record(eq(collegeId), eq(userId), eq("EVENT_FEEDBACK_SUBMIT"),
                eq("EVENT_FEEDBACK"), any(), any());
    }

    @Test
    void feedbackIsClosedBeforeTheEventEnds() {
        event.setEndsAt(Instant.now().plus(1, ChronoUnit.DAYS));
        when(events.findByIdAndCollegeId(eventId, collegeId)).thenReturn(Optional.of(event));
        when(access.activeUser(userId, collegeId)).thenReturn(student);

        assertThrows(IllegalStateException.class,
                () -> service.submit(eventId, new SubmitFeedbackRequest(4, null), userId, collegeId));
        verify(feedbacks, never()).save(any());
    }

    @Test
    void nonAttendeeCannotSubmitFeedback() {
        when(events.findByIdAndCollegeId(eventId, collegeId)).thenReturn(Optional.of(event));
        when(access.activeUser(userId, collegeId)).thenReturn(student);
        when(registrations.findByEventIdAndUserId(eventId, userId)).thenReturn(Optional.empty());
        when(attendance.findByEventIdAndUserId(eventId, userId)).thenReturn(Optional.empty());

        assertThrows(AccessDeniedException.class,
                () -> service.submit(eventId, new SubmitFeedbackRequest(4, null), userId, collegeId));
        verify(feedbacks, never()).save(any());
    }
}
