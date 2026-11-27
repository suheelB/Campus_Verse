package com.campusverse.polls.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;

public record CreatePollRequest(
        @NotBlank @Size(max = 300) String question,
        @Size(max = 2000) String description,
        @NotNull @Size(min = 2, max = 10) List<@NotBlank @Size(max = 200) String> options,
        Instant closesAt
) {
}
