package com.campusverse.clubs.dto;

import com.campusverse.events.domain.Event;

import java.time.Instant;
import java.util.UUID;

public record RecentClubEventDto(
        UUID id,
        String title,
        Instant startsAt,
        Event.Status status,
        long registeredCount,
        long attendedCount
) {
}
