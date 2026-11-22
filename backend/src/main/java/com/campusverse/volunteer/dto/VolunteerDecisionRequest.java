package com.campusverse.volunteer.dto;

import jakarta.validation.constraints.Size;

public record VolunteerDecisionRequest(
        @Size(max = 2000) String note
) {
}
