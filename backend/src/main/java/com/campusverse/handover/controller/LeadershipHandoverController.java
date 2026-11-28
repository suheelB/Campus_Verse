package com.campusverse.handover.controller;

import com.campusverse.handover.dto.LeadershipHandoverDto;
import com.campusverse.handover.service.LeadershipHandoverService;
import com.campusverse.identity.security.CustomUserDetails;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/handovers")
@RequiredArgsConstructor
public class LeadershipHandoverController {

    private final LeadershipHandoverService service;

    @GetMapping
    public List<LeadershipHandoverDto> list(@RequestParam UUID clubId,
                                            @AuthenticationPrincipal CustomUserDetails user) {
        return service.list(clubId, user.getUserId(), user.getCollegeId());
    }

    @PostMapping
    public ResponseEntity<LeadershipHandoverDto> create(
            @Valid @RequestBody LeadershipHandoverDto.CreateRequest request,
            @AuthenticationPrincipal CustomUserDetails user) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(service.create(request, user.getUserId(), user.getCollegeId()));
    }

    @PutMapping("/{id}")
    public LeadershipHandoverDto update(@PathVariable UUID id,
                                        @Valid @RequestBody LeadershipHandoverDto.UpdateRequest request,
                                        @AuthenticationPrincipal CustomUserDetails user) {
        return service.update(id, request, user.getUserId(), user.getCollegeId());
    }
}
