package com.campusverse.venues.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.UUID;

public record VenueDto(
        UUID id,
        String name,
        String location,
        String description,
        Integer capacity,
        String status,
        Instant createdAt
) {
    public record CreateRequest(
            @NotBlank @Size(max = 200) String name,
            @Size(max = 300) String location,
            @Size(max = 5000) String description,
            @Min(1) Integer capacity
    ) {
    }

    public record StatusRequest(
            @NotBlank @Pattern(regexp = "ACTIVE|INACTIVE") String status
    ) {
    }

    public record BookingDto(
            UUID id,
            UUID venueId,
            String venueName,
            UUID clubId,
            String clubName,
            UUID requestedById,
            String requestedByName,
            String title,
            String purpose,
            Instant startsAt,
            Instant endsAt,
            String status,
            String decisionNote,
            String decidedByName,
            Instant decidedAt,
            Instant createdAt
    ) {
    }

    public record BookingRequest(
            @NotNull UUID venueId,
            @NotNull UUID clubId,
            @NotBlank @Size(max = 200) String title,
            @Size(max = 5000) String purpose,
            @NotNull Instant startsAt,
            @NotNull Instant endsAt
    ) {
    }

    public record DecisionRequest(
            boolean approve,
            @Size(max = 1000) String note
    ) {
    }
}
