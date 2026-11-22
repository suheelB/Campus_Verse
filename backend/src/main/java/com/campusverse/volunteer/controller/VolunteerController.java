package com.campusverse.volunteer.controller;

import com.campusverse.collaboration.dto.CollaborationCapabilitiesDto;
import com.campusverse.identity.security.CustomUserDetails;
import com.campusverse.volunteer.domain.VolunteerOpportunity;
import com.campusverse.volunteer.dto.ApplyRequest;
import com.campusverse.volunteer.dto.CreateOpportunityRequest;
import com.campusverse.volunteer.dto.VolunteerApplicationDto;
import com.campusverse.volunteer.dto.VolunteerDecisionRequest;
import com.campusverse.volunteer.dto.VolunteerOpportunityDto;
import com.campusverse.volunteer.service.VolunteerService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/volunteer")
@RequiredArgsConstructor
public class VolunteerController {

    private final VolunteerService service;

    @GetMapping("/capabilities")
    public CollaborationCapabilitiesDto capabilities(@AuthenticationPrincipal CustomUserDetails user) {
        return service.capabilities(user.getUserId(), user.getCollegeId());
    }

    @GetMapping("/opportunities")
    public List<VolunteerOpportunityDto> list(
            @RequestParam(required = false) UUID clubId,
            @RequestParam(required = false) VolunteerOpportunity.Status status,
            @AuthenticationPrincipal CustomUserDetails user) {
        return service.list(user.getCollegeId(), clubId, status, user.getUserId());
    }

    @GetMapping("/opportunities/{id}")
    public VolunteerOpportunityDto get(@PathVariable UUID id,
                                       @AuthenticationPrincipal CustomUserDetails user) {
        return service.get(id, user.getCollegeId(), user.getUserId());
    }

    @PostMapping("/opportunities")
    public ResponseEntity<VolunteerOpportunityDto> create(
            @Valid @RequestBody CreateOpportunityRequest request,
            @AuthenticationPrincipal CustomUserDetails user) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(service.create(request, user.getUserId(), user.getCollegeId()));
    }

    @PostMapping("/opportunities/{id}/close")
    public VolunteerOpportunityDto close(@PathVariable UUID id,
                                         @AuthenticationPrincipal CustomUserDetails user) {
        return service.close(id, user.getUserId(), user.getCollegeId());
    }

    @PostMapping("/opportunities/{id}/apply")
    public ResponseEntity<VolunteerApplicationDto> apply(
            @PathVariable UUID id,
            @Valid @RequestBody(required = false) ApplyRequest request,
            @AuthenticationPrincipal CustomUserDetails user) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(service.apply(id, request, user.getUserId(), user.getCollegeId()));
    }

    @DeleteMapping("/opportunities/{id}/apply")
    public VolunteerApplicationDto withdraw(@PathVariable UUID id,
                                            @AuthenticationPrincipal CustomUserDetails user) {
        return service.withdraw(id, user.getUserId(), user.getCollegeId());
    }

    @GetMapping("/opportunities/{id}/applications")
    public List<VolunteerApplicationDto> applications(@PathVariable UUID id,
                                                      @AuthenticationPrincipal CustomUserDetails user) {
        return service.applications(id, user.getUserId(), user.getCollegeId());
    }

    @PostMapping("/opportunities/{id}/applications/{applicationId}/approve")
    public VolunteerApplicationDto approve(@PathVariable UUID id, @PathVariable UUID applicationId,
                                           @RequestBody(required = false) VolunteerDecisionRequest request,
                                           @AuthenticationPrincipal CustomUserDetails user) {
        return service.decide(id, applicationId, true,
                request == null ? null : request.note(), user.getUserId(), user.getCollegeId());
    }

    @PostMapping("/opportunities/{id}/applications/{applicationId}/reject")
    public VolunteerApplicationDto reject(@PathVariable UUID id, @PathVariable UUID applicationId,
                                          @RequestBody(required = false) VolunteerDecisionRequest request,
                                          @AuthenticationPrincipal CustomUserDetails user) {
        return service.decide(id, applicationId, false,
                request == null ? null : request.note(), user.getUserId(), user.getCollegeId());
    }

    @GetMapping("/applications/me")
    public List<VolunteerApplicationDto> myApplications(@AuthenticationPrincipal CustomUserDetails user) {
        return service.myApplications(user.getUserId(), user.getCollegeId());
    }
}
