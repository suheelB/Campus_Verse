package com.campusverse.memories.controller;

import com.campusverse.identity.security.CustomUserDetails;
import com.campusverse.memories.dto.ClubMemoryDto;
import com.campusverse.memories.service.ClubMemoryService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/memories")
@RequiredArgsConstructor
public class ClubMemoryController {

    private final ClubMemoryService service;

    @GetMapping("/clubs/{clubId}")
    public List<ClubMemoryDto> list(@PathVariable UUID clubId,
                                    @AuthenticationPrincipal CustomUserDetails user) {
        return service.list(clubId, user.getUserId(), user.getCollegeId());
    }

    @PostMapping
    public ResponseEntity<ClubMemoryDto> create(@Valid @RequestBody ClubMemoryDto.CreateRequest request,
                                                @AuthenticationPrincipal CustomUserDetails user) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(service.create(request, user.getUserId(), user.getCollegeId()));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable UUID id,
                                       @AuthenticationPrincipal CustomUserDetails user) {
        service.delete(id, user.getUserId(), user.getCollegeId());
        return ResponseEntity.noContent().build();
    }
}
