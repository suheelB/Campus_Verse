package com.campusverse.polls.dto;

import java.util.UUID;

public record PollOptionDto(
        UUID id,
        String label,
        long voteCount,
        double percentage
) {
}
