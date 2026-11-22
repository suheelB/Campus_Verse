package com.campusverse.task.service;

import com.campusverse.audit.service.AuditService;
import com.campusverse.collaboration.service.CollaborationAccessService;
import com.campusverse.identity.domain.User;
import com.campusverse.notifications.service.NotificationService;
import com.campusverse.task.domain.Task;
import com.campusverse.task.dto.CreateTaskRequest;
import com.campusverse.task.dto.UpdateTaskStatusRequest;
import com.campusverse.task.repository.TaskRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;

import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TaskServiceTest {

    @Mock TaskRepository tasks;
    @Mock CollaborationAccessService access;
    @Mock NotificationService notifications;
    @Mock AuditService audit;

    TaskService service;

    UUID collegeId = UUID.randomUUID();
    UUID actorId = UUID.randomUUID();

    @BeforeEach
    void setUp() {
        service = new TaskService(tasks, access, notifications, audit);
    }

    @Test
    void nonManagerCannotCreateCollegeWideTask() {
        User actor = User.builder().id(actorId).collegeId(collegeId).status(User.Status.ACTIVE).build();
        when(access.activeUser(actorId, collegeId)).thenReturn(actor);
        doThrow(new AccessDeniedException("College administrator permission required"))
                .when(access).requireCollegeAdmin(actorId, collegeId);

        CreateTaskRequest request = new CreateTaskRequest("Plan budget", null, null, null, Task.Priority.HIGH, null);

        assertThrows(AccessDeniedException.class, () -> service.create(request, actorId, collegeId));
        verify(tasks, never()).save(any());
    }

    @Test
    void assigneeCanCompleteOwnTask() {
        User assignee = User.builder().id(actorId).collegeId(collegeId).status(User.Status.ACTIVE).build();
        Task task = Task.builder().id(UUID.randomUUID()).title("Book room").college(com.campusverse.colleges.domain.College.builder().id(collegeId).build())
                .assignedTo(assignee).status(Task.Status.TODO).priority(Task.Priority.MEDIUM).build();
        when(tasks.findByIdAndCollege_Id(task.getId(), collegeId)).thenReturn(Optional.of(task));
        when(tasks.save(task)).thenReturn(task);

        service.updateStatus(task.getId(), new UpdateTaskStatusRequest(Task.Status.COMPLETED), actorId, collegeId);

        assertEquals(Task.Status.COMPLETED, task.getStatus());
        assertNotNull(task.getCompletedAt());
        verify(access, never()).requireClubManager(any(), any(), any());
        verify(audit).record(eq(collegeId), eq(actorId), eq("TASK_STATUS_UPDATE"), eq("TASK"), eq(task.getId()), any());
    }

    @Test
    void unrelatedStudentCannotMoveSomeoneElsesTask() {
        User owner = User.builder().id(UUID.randomUUID()).collegeId(collegeId).status(User.Status.ACTIVE).build();
        Task task = Task.builder().id(UUID.randomUUID()).title("Publish poster")
                .college(com.campusverse.colleges.domain.College.builder().id(collegeId).build())
                .assignedTo(owner).status(Task.Status.TODO).priority(Task.Priority.LOW).build();
        when(tasks.findByIdAndCollege_Id(task.getId(), collegeId)).thenReturn(Optional.of(task));
        doThrow(new AccessDeniedException("Club officer permission required"))
                .when(access).requireClubManager(null, actorId, collegeId);

        assertThrows(AccessDeniedException.class,
                () -> service.updateStatus(task.getId(), new UpdateTaskStatusRequest(Task.Status.COMPLETED), actorId, collegeId));
        verify(tasks, never()).save(any());
    }

    @Test
    void createAssignsAndNotifiesTheAssignee() {
        UUID assigneeId = UUID.randomUUID();
        User actor = User.builder().id(actorId).collegeId(collegeId).status(User.Status.ACTIVE).displayName("Officer").build();
        User assignee = User.builder().id(assigneeId).collegeId(collegeId).status(User.Status.ACTIVE).displayName("Member").build();
        when(access.activeUser(actorId, collegeId)).thenReturn(actor);
        when(access.activeUser(assigneeId, collegeId)).thenReturn(assignee);
        when(access.college(collegeId)).thenReturn(com.campusverse.colleges.domain.College.builder().id(collegeId).build());
        when(tasks.save(any(Task.class))).thenAnswer(invocation -> {
            Task saved = invocation.getArgument(0);
            saved.setId(UUID.randomUUID());
            return saved;
        });

        var dto = service.create(new CreateTaskRequest("Set up stage", "Before 5pm", null, assigneeId,
                Task.Priority.HIGH, null), actorId, collegeId);

        assertEquals("Set up stage", dto.title());
        assertEquals(Task.Status.TODO, dto.status());
        verify(notifications).createNotification(eq(assignee), eq("TASK_ASSIGNED"), anyString(), anyString(), eq("TASK"), any(), any());
        verify(audit).record(eq(collegeId), eq(actorId), eq("TASK_CREATE"), eq("TASK"), any(), any());
    }
}
