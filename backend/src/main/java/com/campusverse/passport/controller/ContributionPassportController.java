package com.campusverse.passport.controller;

import com.campusverse.identity.security.CustomUserDetails;
import com.campusverse.passport.dto.ContributionPassportDto;
import com.campusverse.passport.service.ContributionPassportService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/passport")
@RequiredArgsConstructor
public class ContributionPassportController {

    private final ContributionPassportService service;

    @GetMapping("/me")
    public ContributionPassportDto me(@AuthenticationPrincipal CustomUserDetails user) {
        return service.me(user.getUserId(), user.getCollegeId());
    }
}
