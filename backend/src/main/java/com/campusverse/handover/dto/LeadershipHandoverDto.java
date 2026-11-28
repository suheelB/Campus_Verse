package com.campusverse.handover.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public record LeadershipHandoverDto(
        UUID id,
        UUID clubId,
        String clubName,
        String title,
        String notes,
        String responsibilities,
        String status,
        UUID outgoingUserId,
        String outgoingUserName,
        UUID incomingUserId,
        String incomingUserName,
        LocalDate dueDate,
        UUID createdById,
        String createdByName,
        Instant createdAt,
        Instant updatedAt,
        Instant completedAt
) {
    public record CreateRequest(
            @NotNull UUID clubId,
            @NotBlank @Size(max = 200) String title,
            @Size(max = 10000) String notes,
            @Size(max = 10000) String responsibilities,
            UUID outgoingUserId,
            UUID incomingUserId,
            LocalDate dueDate
    ) {
    }

    public record UpdateRequest(
            @Size(max = 200) String title,
            @Size(max = 10000) String notes,
            @Size(max = 10000) String responsibilities,
            UUID incomingUserId,
            LocalDate dueDate,
            @Pattern(regexp = "DRAFT|IN_PROGRESS|COMPLETED") String status
    ) {
    }
}
