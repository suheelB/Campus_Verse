package com.campusverse.passport.dto;

import java.time.Instant;
import java.util.UUID;

public record PassportClubDto(
        UUID clubId,
        String clubName,
        String roleName,
        boolean leadership,
        Instant joinedAt
) {
}
