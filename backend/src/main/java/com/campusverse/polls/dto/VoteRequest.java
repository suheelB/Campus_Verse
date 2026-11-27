package com.campusverse.polls.dto;

import jakarta.validation.constraints.NotNull;

import java.util.UUID;

public record VoteRequest(
        @NotNull UUID optionId
) {
}
