package com.campusverse.task.dto;

import com.campusverse.task.domain.Task;
import jakarta.validation.constraints.Size;

import java.time.Instant;

public record UpdateTaskRequest(
        @Size(max = 255) String title,
        @Size(max = 10000) String description,
        Task.Priority priority,
        Instant dueDate
) {
}
