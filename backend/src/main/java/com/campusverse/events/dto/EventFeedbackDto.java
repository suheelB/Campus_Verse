package com.campusverse.events.dto;

import java.time.Instant;
import java.util.UUID;

public record EventFeedbackDto(
        UUID id,
        UUID eventId,
        UUID userId,
        String userName,
        int rating,
        String comment,
        Instant createdAt,
        Instant updatedAt
) {
}
