package com.campusverse.memories.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public record ClubMemoryDto(
        UUID id,
        UUID clubId,
        String clubName,
        String title,
        String description,
        String mediaUrl,
        LocalDate occurredOn,
        UUID createdById,
        String createdByName,
        Instant createdAt,
        boolean canManage
) {
    public record CreateRequest(
            @NotNull UUID clubId,
            @NotBlank @Size(max = 200) String title,
            @Size(max = 10000) String description,
            @Size(max = 1000) String mediaUrl,
            LocalDate occurredOn
    ) {
    }
}
