package com.campusverse.venues.controller;

import com.campusverse.identity.security.CustomUserDetails;
import com.campusverse.venues.dto.VenueDto;
import com.campusverse.venues.service.VenueService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/venues")
@RequiredArgsConstructor
public class VenueController {

    private final VenueService service;

    @GetMapping
    public List<VenueDto> venues(@AuthenticationPrincipal CustomUserDetails user) {
        return service.venues(user.getUserId(), user.getCollegeId());
    }

    @PostMapping
    public ResponseEntity<VenueDto> create(@Valid @RequestBody VenueDto.CreateRequest request,
                                           @AuthenticationPrincipal CustomUserDetails user) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(service.create(request, user.getUserId(), user.getCollegeId()));
    }

    @PutMapping("/{id}/status")
    public VenueDto updateStatus(@PathVariable UUID id,
                                 @Valid @RequestBody VenueDto.StatusRequest request,
                                 @AuthenticationPrincipal CustomUserDetails user) {
        return service.updateStatus(id, request, user.getUserId(), user.getCollegeId());
    }

    @GetMapping("/bookings")
    public List<VenueDto.BookingDto> bookings(@RequestParam UUID clubId,
                                              @AuthenticationPrincipal CustomUserDetails user) {
        return service.bookings(clubId, user.getUserId(), user.getCollegeId());
    }

    @PostMapping("/bookings")
    public ResponseEntity<VenueDto.BookingDto> request(
            @Valid @RequestBody VenueDto.BookingRequest request,
            @AuthenticationPrincipal CustomUserDetails user) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(service.request(request, user.getUserId(), user.getCollegeId()));
    }

    @PostMapping("/bookings/{id}/decision")
    public VenueDto.BookingDto decide(@PathVariable UUID id,
                                      @Valid @RequestBody VenueDto.DecisionRequest request,
                                      @AuthenticationPrincipal CustomUserDetails user) {
        return service.decide(id, request, user.getUserId(), user.getCollegeId());
    }

    @PostMapping("/bookings/{id}/cancel")
    public VenueDto.BookingDto cancel(@PathVariable UUID id,
                                      @AuthenticationPrincipal CustomUserDetails user) {
        return service.cancel(id, user.getUserId(), user.getCollegeId());
    }
}
