package com.campusverse.sponsors.controller;

import com.campusverse.identity.security.CustomUserDetails;
import com.campusverse.sponsors.dto.SponsorDto;
import com.campusverse.sponsors.service.SponsorService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/sponsors")
@RequiredArgsConstructor
public class SponsorController {

    private final SponsorService service;

    @GetMapping
    public List<SponsorDto> list(@RequestParam UUID clubId,
                                 @AuthenticationPrincipal CustomUserDetails user) {
        return service.list(clubId, user.getUserId(), user.getCollegeId());
    }

    @PostMapping
    public ResponseEntity<SponsorDto> create(@Valid @RequestBody SponsorDto.CreateRequest request,
                                             @AuthenticationPrincipal CustomUserDetails user) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(service.create(request, user.getUserId(), user.getCollegeId()));
    }

    @PutMapping("/{id}")
    public SponsorDto update(@PathVariable UUID id,
                             @Valid @RequestBody SponsorDto.UpdateRequest request,
                             @AuthenticationPrincipal CustomUserDetails user) {
        return service.update(id, request, user.getUserId(), user.getCollegeId());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable UUID id,
                                       @AuthenticationPrincipal CustomUserDetails user) {
        service.delete(id, user.getUserId(), user.getCollegeId());
        return ResponseEntity.noContent().build();
    }
}
