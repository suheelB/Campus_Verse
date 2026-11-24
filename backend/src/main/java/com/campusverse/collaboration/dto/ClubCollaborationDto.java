package com.campusverse.collaboration.dto;

import com.campusverse.collaboration.domain.ClubCollaboration;

import java.time.Instant;
import java.util.UUID;

public record ClubCollaborationDto(
        UUID id,
        ClubCollaboration.ResourceType resourceType,
        UUID resourceId,
        String resourceTitle,
        UUID hostClubId,
        String hostClubName,
        UUID partnerClubId,
        String partnerClubName,
        ClubCollaboration.Status status,
        String message,
        UUID invitedById,
        String invitedByName,
        Instant invitedAt,
        UUID respondedById,
        String respondedByName,
        Instant respondedAt,
        Instant createdAt
) {
}
