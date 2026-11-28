package com.campusverse.mentorship.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.UUID;

public record MentorshipOfferDto(
        UUID id,
        UUID mentorId,
        String mentorName,
        String expertise,
        String bio,
        int capacity,
        String status,
        long requestCount,
        long acceptedCount,
        boolean mine,
        Instant createdAt,
        Instant updatedAt
) {
    public record CreateRequest(
            @NotBlank @Size(max = 300) String expertise,
            @Size(max = 5000) String bio,
            @Min(1) Integer capacity
    ) {
    }

    public record UpdateRequest(
            @Size(max = 300) String expertise,
            @Size(max = 5000) String bio,
            @Min(1) Integer capacity,
            @Pattern(regexp = "OPEN|CLOSED") String status
    ) {
    }

    public record RequestDto(
            UUID id,
            UUID offerId,
            String expertise,
            UUID mentorId,
            String mentorName,
            UUID menteeId,
            String menteeName,
            String message,
            String status,
            Instant decidedAt,
            Instant createdAt
    ) {
    }

    public record RequestCreate(@Size(max = 5000) String message) {
    }

    public record DecisionRequest(boolean approve) {
    }
}
