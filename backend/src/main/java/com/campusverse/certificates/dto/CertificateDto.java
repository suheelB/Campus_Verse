package com.campusverse.certificates.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.UUID;

public record CertificateDto(
        UUID id,
        UUID clubId,
        String clubName,
        UUID recipientId,
        String recipientName,
        String recipientEmail,
        String title,
        String description,
        String certificateNumber,
        String issuedByName,
        Instant issuedAt,
        Instant revokedAt,
        String revocationReason
) {
    public record IssueRequest(
            UUID clubId,
            @NotNull UUID recipientId,
            @NotBlank @Size(max = 200) String title,
            @Size(max = 5000) String description
    ) {
    }

    public record RevokeRequest(@Size(max = 1000) String reason) {
    }
}
