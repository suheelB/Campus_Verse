package com.campusverse.task.dto;

import com.campusverse.task.domain.Task;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.UUID;

public record CreateTaskRequest(
        @NotBlank @Size(max = 255) String title,
        @Size(max = 10000) String description,
        UUID clubId,
        UUID assignedToId,
        @NotNull Task.Priority priority,
        Instant dueDate
) {
}
