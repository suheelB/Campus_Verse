package com.campusverse.equipment.controller;

import com.campusverse.equipment.dto.EquipmentDto;
import com.campusverse.equipment.service.EquipmentService;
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
@RequestMapping("/equipment")
@RequiredArgsConstructor
public class EquipmentController {

    private final EquipmentService service;

    @GetMapping
    public List<EquipmentDto> items(@AuthenticationPrincipal CustomUserDetails user) {
        return service.items(user.getUserId(), user.getCollegeId());
    }

    @PostMapping
    public ResponseEntity<EquipmentDto> create(@Valid @RequestBody EquipmentDto.CreateRequest request,
                                               @AuthenticationPrincipal CustomUserDetails user) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(service.create(request, user.getUserId(), user.getCollegeId()));
    }

    @PutMapping("/{id}/status")
    public EquipmentDto updateStatus(@PathVariable UUID id,
                                     @Valid @RequestBody EquipmentDto.StatusRequest request,
                                     @AuthenticationPrincipal CustomUserDetails user) {
        return service.updateStatus(id, request, user.getUserId(), user.getCollegeId());
    }

    @GetMapping("/bookings")
    public List<EquipmentDto.BookingDto> bookings(@RequestParam UUID clubId,
                                                  @AuthenticationPrincipal CustomUserDetails user) {
        return service.bookings(clubId, user.getUserId(), user.getCollegeId());
    }

    @PostMapping("/bookings")
    public ResponseEntity<EquipmentDto.BookingDto> request(
            @Valid @RequestBody EquipmentDto.BookingRequest request,
            @AuthenticationPrincipal CustomUserDetails user) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(service.request(request, user.getUserId(), user.getCollegeId()));
    }

    @PostMapping("/bookings/{id}/decision")
    public EquipmentDto.BookingDto decide(@PathVariable UUID id,
                                          @Valid @RequestBody EquipmentDto.DecisionRequest request,
                                          @AuthenticationPrincipal CustomUserDetails user) {
        return service.decide(id, request, user.getUserId(), user.getCollegeId());
    }

    @PostMapping("/bookings/{id}/cancel")
    public EquipmentDto.BookingDto cancel(@PathVariable UUID id,
                                          @AuthenticationPrincipal CustomUserDetails user) {
        return service.cancel(id, user.getUserId(), user.getCollegeId());
    }
}
