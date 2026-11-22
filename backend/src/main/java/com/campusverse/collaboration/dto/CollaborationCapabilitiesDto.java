package com.campusverse.collaboration.dto;

import java.util.List;
import java.util.UUID;

/**
 * Tells the collaboration UI which club workspaces the signed-in user can
 * manage. The server still enforces every permission; this only decides which
 * forms to show.
 */
public record CollaborationCapabilitiesDto(boolean collegeAdmin, List<ManagedClubDto> managedClubs) {

    public record ManagedClubDto(UUID id, String name) {
    }
}
