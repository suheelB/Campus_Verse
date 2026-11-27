package com.campusverse.polls.controller;

import com.campusverse.identity.security.CustomUserDetails;
import com.campusverse.polls.dto.ClubPollDto;
import com.campusverse.polls.dto.CreatePollRequest;
import com.campusverse.polls.dto.VoteRequest;
import com.campusverse.polls.service.PollService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/polls")
@RequiredArgsConstructor
public class PollController {

    private final PollService service;

    @GetMapping("/clubs/{clubId}")
    public List<ClubPollDto> list(@PathVariable UUID clubId,
                                  @AuthenticationPrincipal CustomUserDetails user) {
        return service.list(clubId, user.getUserId(), user.getCollegeId());
    }

    @PostMapping("/clubs/{clubId}")
    public ResponseEntity<ClubPollDto> create(@PathVariable UUID clubId,
                                              @Valid @RequestBody CreatePollRequest request,
                                              @AuthenticationPrincipal CustomUserDetails user) {
        ClubPollDto created = service.create(clubId, request, user.getUserId(), user.getCollegeId());
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PostMapping("/{pollId}/vote")
    public ClubPollDto vote(@PathVariable UUID pollId,
                            @Valid @RequestBody VoteRequest request,
                            @AuthenticationPrincipal CustomUserDetails user) {
        return service.vote(pollId, request, user.getUserId(), user.getCollegeId());
    }

    @PostMapping("/{pollId}/close")
    public ClubPollDto close(@PathVariable UUID pollId,
                             @AuthenticationPrincipal CustomUserDetails user) {
        return service.close(pollId, user.getUserId(), user.getCollegeId());
    }
}
