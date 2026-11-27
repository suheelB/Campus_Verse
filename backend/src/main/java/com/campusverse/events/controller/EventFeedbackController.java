package com.campusverse.events.controller;

import com.campusverse.events.dto.EventFeedbackDto;
import com.campusverse.events.dto.EventFeedbackSummaryDto;
import com.campusverse.events.dto.SubmitFeedbackRequest;
import com.campusverse.events.service.EventFeedbackService;
import com.campusverse.identity.security.CustomUserDetails;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/events/{eventId}/feedback")
@RequiredArgsConstructor
public class EventFeedbackController {

    private final EventFeedbackService service;

    @GetMapping
    public EventFeedbackSummaryDto summary(@PathVariable UUID eventId,
                                           @AuthenticationPrincipal CustomUserDetails user) {
        return service.summary(eventId, user.getUserId(), user.getCollegeId());
    }

    @PostMapping
    public ResponseEntity<EventFeedbackDto> submit(
            @PathVariable UUID eventId,
            @Valid @RequestBody SubmitFeedbackRequest request,
            @AuthenticationPrincipal CustomUserDetails user) {
        EventFeedbackDto saved = service.submit(eventId, request, user.getUserId(), user.getCollegeId());
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }
}
