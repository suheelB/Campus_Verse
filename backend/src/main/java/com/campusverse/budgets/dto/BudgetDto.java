package com.campusverse.budgets.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public record BudgetDto(
        UUID id,
        UUID clubId,
        String clubName,
        String title,
        String purpose,
        BigDecimal amount,
        BigDecimal spentAmount,
        BigDecimal remainingAmount,
        String status,
        UUID requestedById,
        String requestedByName,
        String decisionNote,
        String decidedByName,
        Instant decidedAt,
        Instant createdAt
) {
    public record CreateRequest(
            @NotNull UUID clubId,
            @NotBlank @Size(max = 200) String title,
            @Size(max = 5000) String purpose,
            @NotNull @DecimalMin("0.01") BigDecimal amount
    ) {
    }

    public record DecisionRequest(
            boolean approve,
            @Size(max = 1000) String note
    ) {
    }

    public record ExpenseDto(
            UUID id,
            UUID budgetRequestId,
            UUID clubId,
            String title,
            BigDecimal amount,
            LocalDate incurredOn,
            String receiptUrl,
            UUID recordedById,
            String recordedByName,
            Instant createdAt
    ) {
    }

    public record ExpenseRequest(
            @NotBlank @Size(max = 200) String title,
            @NotNull @DecimalMin("0.01") BigDecimal amount,
            LocalDate incurredOn,
            @Size(max = 1000) String receiptUrl
    ) {
    }
}
