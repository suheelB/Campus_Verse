package com.campusverse.discussions.controller;

import com.campusverse.discussions.dto.CreateThreadRequest;
import com.campusverse.discussions.dto.DiscussionMessageDto;
import com.campusverse.discussions.dto.DiscussionThreadDto;
import com.campusverse.discussions.dto.PostMessageRequest;
import com.campusverse.discussions.service.DiscussionService;
import com.campusverse.identity.security.CustomUserDetails;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/discussions")
@RequiredArgsConstructor
public class DiscussionController {

    private final DiscussionService service;

    @GetMapping("/clubs/{clubId}/threads")
    public List<DiscussionThreadDto> threads(@PathVariable UUID clubId,
                                             @AuthenticationPrincipal CustomUserDetails user) {
        return service.threads(clubId, user.getUserId(), user.getCollegeId());
    }

    @PostMapping("/clubs/{clubId}/threads")
    public ResponseEntity<DiscussionThreadDto> createThread(
            @PathVariable UUID clubId,
            @Valid @RequestBody CreateThreadRequest request,
            @AuthenticationPrincipal CustomUserDetails user) {
        DiscussionThreadDto created = service.createThread(clubId, request, user.getUserId(), user.getCollegeId());
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping("/threads/{threadId}/messages")
    public List<DiscussionMessageDto> messages(@PathVariable UUID threadId,
                                               @AuthenticationPrincipal CustomUserDetails user) {
        return service.messages(threadId, user.getUserId(), user.getCollegeId());
    }

    @PostMapping("/threads/{threadId}/messages")
    public ResponseEntity<DiscussionMessageDto> postMessage(
            @PathVariable UUID threadId,
            @Valid @RequestBody PostMessageRequest request,
            @AuthenticationPrincipal CustomUserDetails user) {
        DiscussionMessageDto created = service.postMessage(
                threadId, request, user.getUserId(), user.getCollegeId());
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @DeleteMapping("/threads/{threadId}")
    public ResponseEntity<Void> deleteThread(@PathVariable UUID threadId,
                                             @AuthenticationPrincipal CustomUserDetails user) {
        service.deleteThread(threadId, user.getUserId(), user.getCollegeId());
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/threads/{threadId}/messages/{messageId}")
    public ResponseEntity<Void> deleteMessage(@PathVariable UUID threadId,
                                              @PathVariable UUID messageId,
                                              @AuthenticationPrincipal CustomUserDetails user) {
        service.deleteMessage(threadId, messageId, user.getUserId(), user.getCollegeId());
        return ResponseEntity.noContent().build();
    }

    @GetMapping(value = "/clubs/{clubId}/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter stream(@PathVariable UUID clubId,
                             @AuthenticationPrincipal CustomUserDetails user) {
        return service.subscribe(clubId, user.getUserId(), user.getCollegeId());
    }
}
