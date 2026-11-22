package com.campusverse.task.controller;

import com.campusverse.collaboration.dto.CollaborationCapabilitiesDto;
import com.campusverse.identity.security.CustomUserDetails;
import com.campusverse.task.domain.Task;
import com.campusverse.task.dto.AssignTaskRequest;
import com.campusverse.task.dto.AssignableUserDto;
import com.campusverse.task.dto.CreateTaskRequest;
import com.campusverse.task.dto.TaskDto;
import com.campusverse.task.dto.UpdateTaskRequest;
import com.campusverse.task.dto.UpdateTaskStatusRequest;
import com.campusverse.task.service.TaskService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/tasks")
@RequiredArgsConstructor
public class TaskController {

    private final TaskService service;

    @GetMapping("/capabilities")
    public CollaborationCapabilitiesDto capabilities(@AuthenticationPrincipal CustomUserDetails user) {
        return service.capabilities(user.getUserId(), user.getCollegeId());
    }

    @GetMapping
    public List<TaskDto> list(
            @RequestParam(required = false) UUID clubId,
            @RequestParam(required = false) Task.Status status,
            @RequestParam(defaultValue = "false") boolean mine,
            @AuthenticationPrincipal CustomUserDetails user) {
        return service.list(user.getCollegeId(), clubId, status, mine, user.getUserId());
    }

    @GetMapping("/assignable-users")
    public List<AssignableUserDto> assignableUsers(@RequestParam(required = false) UUID clubId,
                                                   @AuthenticationPrincipal CustomUserDetails user) {
        return service.assignableUsers(clubId, user.getUserId(), user.getCollegeId());
    }

    @GetMapping("/{id}")
    public TaskDto get(@PathVariable UUID id, @AuthenticationPrincipal CustomUserDetails user) {
        return service.get(id, user.getUserId(), user.getCollegeId());
    }

    @PostMapping
    public ResponseEntity<TaskDto> create(@Valid @RequestBody CreateTaskRequest request,
                                          @AuthenticationPrincipal CustomUserDetails user) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(service.create(request, user.getUserId(), user.getCollegeId()));
    }

    @PutMapping("/{id}")
    public TaskDto update(@PathVariable UUID id, @Valid @RequestBody UpdateTaskRequest request,
                          @AuthenticationPrincipal CustomUserDetails user) {
        return service.update(id, request, user.getUserId(), user.getCollegeId());
    }

    @PostMapping("/{id}/status")
    public TaskDto updateStatus(@PathVariable UUID id, @Valid @RequestBody UpdateTaskStatusRequest request,
                                @AuthenticationPrincipal CustomUserDetails user) {
        return service.updateStatus(id, request, user.getUserId(), user.getCollegeId());
    }

    @PostMapping("/{id}/assign")
    public TaskDto assign(@PathVariable UUID id, @Valid @RequestBody AssignTaskRequest request,
                          @AuthenticationPrincipal CustomUserDetails user) {
        return service.assign(id, request, user.getUserId(), user.getCollegeId());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable UUID id,
                                       @AuthenticationPrincipal CustomUserDetails user) {
        service.delete(id, user.getUserId(), user.getCollegeId());
        return ResponseEntity.noContent().build();
    }
}
