package com.campusverse.volunteer.dto;

import jakarta.validation.constraints.Size;

public record ApplyRequest(
        @Size(max = 2000) String message
) {
}
