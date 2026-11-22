package com.campusverse.task.service;

import com.campusverse.audit.service.AuditService;
import com.campusverse.clubs.domain.Club;
import com.campusverse.collaboration.dto.CollaborationCapabilitiesDto;
import com.campusverse.collaboration.service.CollaborationAccessService;
import com.campusverse.identity.domain.User;
import com.campusverse.notifications.service.NotificationService;
import com.campusverse.task.domain.Task;
import com.campusverse.task.dto.AssignTaskRequest;
import com.campusverse.task.dto.AssignableUserDto;
import com.campusverse.task.dto.CreateTaskRequest;
import com.campusverse.task.dto.TaskDto;
import com.campusverse.task.dto.UpdateTaskRequest;
import com.campusverse.task.dto.UpdateTaskStatusRequest;
import com.campusverse.task.repository.TaskRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional
public class TaskService {

    private final TaskRepository tasks;
    private final CollaborationAccessService access;
    private final NotificationService notifications;
    private final AuditService audit;

    @Transactional(readOnly = true)
    public CollaborationCapabilitiesDto capabilities(UUID userId, UUID collegeId) {
        return access.capabilities(userId, collegeId);
    }

    @Transactional(readOnly = true)
    public List<TaskDto> list(UUID collegeId, UUID clubId, Task.Status status, boolean mine, UUID viewerId) {
        List<Task> result;
        if (mine) {
            access.activeUser(viewerId, collegeId);
            result = tasks.findAssigned(collegeId, viewerId, status);
        } else if (clubId != null) {
            Club club = access.clubInCollege(clubId, collegeId);
            access.requireClubManager(club, viewerId, collegeId);
            result = tasks.searchClub(collegeId, clubId, status);
        } else if (access.isCollegeAdmin(viewerId, collegeId)) {
            result = tasks.searchCollege(collegeId, status);
        } else {
            access.activeUser(viewerId, collegeId);
            result = tasks.findAssigned(collegeId, viewerId, status);
        }
        return result.stream().map(this::toDto).toList();
    }

    @Transactional(readOnly = true)
    public TaskDto get(UUID taskId, UUID viewerId, UUID collegeId) {
        Task task = task(taskId, collegeId);
        requireView(task, viewerId, collegeId);
        return toDto(task);
    }

    @Transactional(readOnly = true)
    public List<AssignableUserDto> assignableUsers(UUID clubId, UUID actorId, UUID collegeId) {
        return access.assignableUsers(clubId, actorId, collegeId).stream()
                .map(user -> new AssignableUserDto(user.getId(), user.getDisplayName(), user.getEmail()))
                .toList();
    }

    public TaskDto create(CreateTaskRequest request, UUID actorId, UUID collegeId) {
        User actor = access.activeUser(actorId, collegeId);
        Club club = null;
        if (request.clubId() != null) {
            club = access.clubInCollege(request.clubId(), collegeId);
            access.requireClubManager(club, actorId, collegeId);
        } else {
            access.requireCollegeAdmin(actorId, collegeId);
        }
        User assignee = request.assignedToId() == null
                ? null
                : access.activeUser(request.assignedToId(), collegeId);

        Task task = Task.builder()
                .title(request.title().trim())
                .description(trimToNull(request.description()))
                .college(access.college(collegeId))
                .club(club)
                .assignedTo(assignee)
                .status(Task.Status.TODO)
                .priority(request.priority())
                .dueDate(request.dueDate())
                .createdBy(actor)
                .build();
        Task saved = tasks.save(task);
        audit.record(collegeId, actorId, "TASK_CREATE", "TASK", saved.getId(),
                Map.of("title", saved.getTitle(), "priority", saved.getPriority().name()));
        notifyAssignment(saved, actor);
        return toDto(saved);
    }

    public TaskDto update(UUID taskId, UpdateTaskRequest request, UUID actorId, UUID collegeId) {
        Task task = task(taskId, collegeId);
        access.requireClubManager(task.getClub(), actorId, collegeId);
        if (request.title() != null && !request.title().isBlank()) {
            task.setTitle(request.title().trim());
        }
        if (request.description() != null) {
            task.setDescription(trimToNull(request.description()));
        }
        if (request.priority() != null) {
            task.setPriority(request.priority());
        }
        if (request.dueDate() != null) {
            task.setDueDate(request.dueDate());
        }
        Task saved = tasks.save(task);
        audit.record(collegeId, actorId, "TASK_UPDATE", "TASK", saved.getId(),
                Map.of("title", saved.getTitle()));
        return toDto(saved);
    }

    public TaskDto updateStatus(UUID taskId, UpdateTaskStatusRequest request, UUID actorId, UUID collegeId) {
        Task task = task(taskId, collegeId);
        boolean assignee = task.getAssignedTo() != null && task.getAssignedTo().getId().equals(actorId);
        if (!assignee) {
            access.requireClubManager(task.getClub(), actorId, collegeId);
        }
        Task.Status previous = task.getStatus();
        task.setStatus(request.status());
        task.setCompletedAt(request.status() == Task.Status.COMPLETED ? Instant.now() : null);
        Task saved = tasks.save(task);
        audit.record(collegeId, actorId, "TASK_STATUS_UPDATE", "TASK", saved.getId(),
                Map.of("title", saved.getTitle(), "from", previous.name(), "to", request.status().name()));
        return toDto(saved);
    }

    public TaskDto assign(UUID taskId, AssignTaskRequest request, UUID actorId, UUID collegeId) {
        Task task = task(taskId, collegeId);
        access.requireClubManager(task.getClub(), actorId, collegeId);
        User actor = access.activeUser(actorId, collegeId);
        User assignee = access.activeUser(request.userId(), collegeId);
        task.setAssignedTo(assignee);
        Task saved = tasks.save(task);
        audit.record(collegeId, actorId, "TASK_ASSIGN", "TASK", saved.getId(),
                Map.of("title", saved.getTitle(), "assignedTo", assignee.getId().toString()));
        notifyAssignment(saved, actor);
        return toDto(saved);
    }

    public void delete(UUID taskId, UUID actorId, UUID collegeId) {
        Task task = task(taskId, collegeId);
        access.requireClubManager(task.getClub(), actorId, collegeId);
        audit.record(collegeId, actorId, "TASK_DELETE", "TASK", task.getId(),
                Map.of("title", task.getTitle()));
        tasks.delete(task);
    }

    private void notifyAssignment(Task task, User actor) {
        if (task.getAssignedTo() == null || task.getAssignedTo().getId().equals(actor.getId())) {
            return;
        }
        notifications.createNotification(task.getAssignedTo(), "TASK_ASSIGNED", "New task assigned",
                actor.getDisplayName() + " assigned you \"" + task.getTitle() + "\".",
                "TASK", task.getId(), null);
    }

    private void requireView(Task task, UUID viewerId, UUID collegeId) {
        if (access.isCollegeAdmin(viewerId, collegeId)) {
            return;
        }
        if (task.getAssignedTo() != null && task.getAssignedTo().getId().equals(viewerId)) {
            return;
        }
        if (task.getCreatedBy() != null && task.getCreatedBy().getId().equals(viewerId)) {
            return;
        }
        access.requireClubManager(task.getClub(), viewerId, collegeId);
    }

    private Task task(UUID taskId, UUID collegeId) {
        return tasks.findByIdAndCollege_Id(taskId, collegeId)
                .orElseThrow(() -> new EntityNotFoundException("Task not found"));
    }

    private TaskDto toDto(Task task) {
        return new TaskDto(
                task.getId(),
                task.getCollege().getId(),
                task.getClub() == null ? null : task.getClub().getId(),
                task.getClub() == null ? null : task.getClub().getName(),
                task.getTitle(),
                task.getDescription(),
                task.getStatus(),
                task.getPriority(),
                task.getDueDate(),
                task.getCompletedAt(),
                task.getAssignedTo() == null ? null : task.getAssignedTo().getId(),
                task.getAssignedTo() == null ? null : task.getAssignedTo().getDisplayName(),
                task.getCreatedBy() == null ? null : task.getCreatedBy().getId(),
                task.getCreatedBy() == null ? null : task.getCreatedBy().getDisplayName(),
                task.getCreatedAt());
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
