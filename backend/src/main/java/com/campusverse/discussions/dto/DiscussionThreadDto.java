package com.campusverse.discussions.dto;

import java.time.Instant;
import java.util.UUID;

public record DiscussionThreadDto(
        UUID id,
        UUID clubId,
        String clubName,
        String title,
        UUID createdById,
        String createdByName,
        int messageCount,
        Instant lastMessageAt,
        Instant createdAt,
        boolean canDelete
) {
}
