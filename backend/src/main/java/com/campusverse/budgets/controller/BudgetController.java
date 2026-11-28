package com.campusverse.budgets.controller;

import com.campusverse.budgets.dto.BudgetDto;
import com.campusverse.budgets.service.BudgetService;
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
@RequestMapping("/budgets")
@RequiredArgsConstructor
public class BudgetController {

    private final BudgetService service;

    @GetMapping
    public List<BudgetDto> list(@RequestParam UUID clubId,
                                @AuthenticationPrincipal CustomUserDetails user) {
        return service.list(clubId, user.getUserId(), user.getCollegeId());
    }

    @PostMapping
    public ResponseEntity<BudgetDto> create(@Valid @RequestBody BudgetDto.CreateRequest request,
                                            @AuthenticationPrincipal CustomUserDetails user) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(service.create(request, user.getUserId(), user.getCollegeId()));
    }

    @PostMapping("/{id}/decision")
    public BudgetDto decide(@PathVariable UUID id,
                            @Valid @RequestBody BudgetDto.DecisionRequest request,
                            @AuthenticationPrincipal CustomUserDetails user) {
        return service.decide(id, request, user.getUserId(), user.getCollegeId());
    }

    @GetMapping("/{id}/expenses")
    public List<BudgetDto.ExpenseDto> expenses(@PathVariable UUID id,
                                               @AuthenticationPrincipal CustomUserDetails user) {
        return service.expenses(id, user.getUserId(), user.getCollegeId());
    }

    @PostMapping("/{id}/expenses")
    public ResponseEntity<BudgetDto.ExpenseDto> addExpense(
            @PathVariable UUID id,
            @Valid @RequestBody BudgetDto.ExpenseRequest request,
            @AuthenticationPrincipal CustomUserDetails user) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(service.addExpense(id, request, user.getUserId(), user.getCollegeId()));
    }
}
