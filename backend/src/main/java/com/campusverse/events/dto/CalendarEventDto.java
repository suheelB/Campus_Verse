package com.campusverse.events.dto;

import com.campusverse.events.domain.Event;
import com.campusverse.events.domain.EventRegistration;

import java.time.Instant;
import java.util.UUID;

public record CalendarEventDto(
        UUID id,
        String title,
        UUID clubId,
        String clubName,
        String venue,
        Instant startsAt,
        Instant endsAt,
        Event.Status status,
        EventRegistration.Status userRegistrationStatus
) {
}
