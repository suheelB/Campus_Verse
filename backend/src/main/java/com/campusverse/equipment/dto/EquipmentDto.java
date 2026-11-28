package com.campusverse.equipment.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.UUID;

public record EquipmentDto(
        UUID id,
        UUID clubId,
        String clubName,
        String name,
        String category,
        String description,
        int totalQuantity,
        String status,
        Instant createdAt
) {
    public record CreateRequest(
            UUID clubId,
            @NotBlank @Size(max = 200) String name,
            @Size(max = 100) String category,
            @Size(max = 5000) String description,
            @Min(1) int totalQuantity
    ) {
    }

    public record StatusRequest(
            @NotBlank @Pattern(regexp = "ACTIVE|INACTIVE") String status
    ) {
    }

    public record BookingDto(
            UUID id,
            UUID equipmentId,
            String equipmentName,
            UUID clubId,
            String clubName,
            UUID requestedById,
            String requestedByName,
            int quantity,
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
            @NotNull UUID equipmentId,
            @NotNull UUID clubId,
            @Min(1) int quantity,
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
