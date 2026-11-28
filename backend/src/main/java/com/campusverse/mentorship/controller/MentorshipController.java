package com.campusverse.mentorship.controller;

import com.campusverse.identity.security.CustomUserDetails;
import com.campusverse.mentorship.dto.MentorshipOfferDto;
import com.campusverse.mentorship.service.MentorshipService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/mentorship")
@RequiredArgsConstructor
public class MentorshipController {

    private final MentorshipService service;

    @GetMapping("/offers")
    public List<MentorshipOfferDto> offers(@AuthenticationPrincipal CustomUserDetails user) {
        return service.offers(user.getUserId(), user.getCollegeId());
    }

    @PostMapping("/offers")
    public ResponseEntity<MentorshipOfferDto> createOffer(
            @Valid @RequestBody MentorshipOfferDto.CreateRequest request,
            @AuthenticationPrincipal CustomUserDetails user) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(service.createOffer(request, user.getUserId(), user.getCollegeId()));
    }

    @PutMapping("/offers/{id}")
    public MentorshipOfferDto updateOffer(@PathVariable UUID id,
                                          @Valid @RequestBody MentorshipOfferDto.UpdateRequest request,
                                          @AuthenticationPrincipal CustomUserDetails user) {
        return service.updateOffer(id, request, user.getUserId(), user.getCollegeId());
    }

    @PostMapping("/offers/{id}/requests")
    public ResponseEntity<MentorshipOfferDto.RequestDto> request(
            @PathVariable UUID id,
            @Valid @RequestBody MentorshipOfferDto.RequestCreate request,
            @AuthenticationPrincipal CustomUserDetails user) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(service.request(id, request, user.getUserId(), user.getCollegeId()));
    }

    @GetMapping("/requests")
    public List<MentorshipOfferDto.RequestDto> requests(
            @AuthenticationPrincipal CustomUserDetails user) {
        return service.requests(user.getUserId(), user.getCollegeId());
    }

    @PostMapping("/requests/{id}/decision")
    public MentorshipOfferDto.RequestDto decide(
            @PathVariable UUID id,
            @Valid @RequestBody MentorshipOfferDto.DecisionRequest request,
            @AuthenticationPrincipal CustomUserDetails user) {
        return service.decide(id, request, user.getUserId(), user.getCollegeId());
    }

    @PostMapping("/requests/{id}/cancel")
    public MentorshipOfferDto.RequestDto cancel(@PathVariable UUID id,
                                                @AuthenticationPrincipal CustomUserDetails user) {
        return service.cancel(id, user.getUserId(), user.getCollegeId());
    }
}
