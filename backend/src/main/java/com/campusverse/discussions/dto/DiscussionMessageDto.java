package com.campusverse.discussions.dto;

import java.time.Instant;
import java.util.UUID;

public record DiscussionMessageDto(
        UUID id,
        UUID threadId,
        UUID authorId,
        String authorName,
        String body,
        Instant createdAt,
        boolean mine,
        boolean canDelete
) {
}
