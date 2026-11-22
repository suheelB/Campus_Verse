package com.campusverse.task.dto;

import com.campusverse.task.domain.Task;
import jakarta.validation.constraints.NotNull;

public record UpdateTaskStatusRequest(
        @NotNull Task.Status status
) {
}
