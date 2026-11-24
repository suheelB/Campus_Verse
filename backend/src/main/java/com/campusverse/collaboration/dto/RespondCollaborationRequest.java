package com.campusverse.collaboration.dto;

import jakarta.validation.constraints.NotNull;

public record RespondCollaborationRequest(
        @NotNull Boolean accept
) {
}
