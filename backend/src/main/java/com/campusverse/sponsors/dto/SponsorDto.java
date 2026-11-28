package com.campusverse.sponsors.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public record SponsorDto(
        UUID id,
        UUID clubId,
        String clubName,
        String name,
        String contactName,
        String contactEmail,
        String tier,
        BigDecimal amountCommitted,
        String status,
        String notes,
        UUID createdById,
        String createdByName,
        Instant createdAt,
        Instant updatedAt
) {
    public record CreateRequest(
            @NotNull UUID clubId,
            @NotBlank @Size(max = 200) String name,
            @Size(max = 200) String contactName,
            @Email @Size(max = 255) String contactEmail,
            @Size(max = 100) String tier,
            @DecimalMin("0.00") BigDecimal amountCommitted,
            @Pattern(regexp = "PROSPECT|ACTIVE|COMPLETED|DECLINED") String status,
            @Size(max = 5000) String notes
    ) {
    }

    public record UpdateRequest(
            @Size(max = 200) String name,
            @Size(max = 200) String contactName,
            @Email @Size(max = 255) String contactEmail,
            @Size(max = 100) String tier,
            @DecimalMin("0.00") BigDecimal amountCommitted,
            @Pattern(regexp = "PROSPECT|ACTIVE|COMPLETED|DECLINED") String status,
            @Size(max = 5000) String notes
    ) {
    }
}
