package com.campusverse.task.dto;

import com.campusverse.task.domain.Task;

import java.time.Instant;
import java.util.UUID;

public record TaskDto(
        UUID id,
        UUID collegeId,
        UUID clubId,
        String clubName,
        String title,
        String description,
        Task.Status status,
        Task.Priority priority,
        Instant dueDate,
        Instant completedAt,
        UUID assignedToId,
        String assignedToName,
        UUID createdById,
        String createdByName,
        Instant createdAt
) {
}
