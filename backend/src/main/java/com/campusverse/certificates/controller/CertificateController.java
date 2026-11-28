package com.campusverse.certificates.controller;

import com.campusverse.certificates.dto.CertificateDto;
import com.campusverse.certificates.service.CertificateService;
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
@RequestMapping("/certificates")
@RequiredArgsConstructor
public class CertificateController {

    private final CertificateService service;

    @GetMapping("/me")
    public List<CertificateDto> mine(@AuthenticationPrincipal CustomUserDetails user) {
        return service.mine(user.getUserId(), user.getCollegeId());
    }

    @GetMapping("/clubs/{clubId}")
    public List<CertificateDto> club(@PathVariable UUID clubId,
                                     @AuthenticationPrincipal CustomUserDetails user) {
        return service.club(clubId, user.getUserId(), user.getCollegeId());
    }

    @PostMapping
    public ResponseEntity<CertificateDto> issue(@Valid @RequestBody CertificateDto.IssueRequest request,
                                                @AuthenticationPrincipal CustomUserDetails user) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(service.issue(request, user.getUserId(), user.getCollegeId()));
    }

    @PostMapping("/{id}/revoke")
    public CertificateDto revoke(@PathVariable UUID id,
                                 @Valid @RequestBody CertificateDto.RevokeRequest request,
                                 @AuthenticationPrincipal CustomUserDetails user) {
        return service.revoke(id, request, user.getUserId(), user.getCollegeId());
    }
}
