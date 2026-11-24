package com.campusverse.collaboration.dto;

import com.campusverse.collaboration.domain.ClubCollaboration;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.UUID;

public record InviteClubRequest(
        @NotNull ClubCollaboration.ResourceType resourceType,
        @NotNull UUID resourceId,
        @NotNull UUID partnerClubId,
        @Size(max = 1000) String message
) {
}
