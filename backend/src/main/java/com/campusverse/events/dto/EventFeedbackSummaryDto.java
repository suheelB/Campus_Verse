package com.campusverse.events.dto;

import java.util.List;
import java.util.UUID;

public record EventFeedbackSummaryDto(
        UUID eventId,
        String eventTitle,
        boolean eventEnded,
        boolean canSubmit,
        EventFeedbackDto myFeedback,
        double averageRating,
        long totalFeedback,
        boolean manager,
        List<EventFeedbackDto> feedback
) {
}
