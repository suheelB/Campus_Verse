package com.campusverse.collaboration.dto;

import com.campusverse.collaboration.domain.ClubCollaboration;

import java.util.UUID;

/**
 * Partner club attached to an event or task, as shown on its detail view.
 */
public record CollaborationPartnerDto(
        UUID collaborationId,
        UUID clubId,
        String clubName,
        ClubCollaboration.Status status
) {
}
