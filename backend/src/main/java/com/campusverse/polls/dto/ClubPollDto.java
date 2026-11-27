package com.campusverse.polls.dto;

import com.campusverse.polls.domain.ClubPoll;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record ClubPollDto(
        UUID id,
        UUID clubId,
        String clubName,
        String question,
        String description,
        ClubPoll.Status status,
        Instant closesAt,
        UUID createdById,
        String createdByName,
        Instant createdAt,
        long totalVotes,
        UUID myOptionId,
        boolean canManage,
        List<PollOptionDto> options
) {
}
