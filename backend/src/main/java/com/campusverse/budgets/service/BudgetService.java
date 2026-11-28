package com.campusverse.budgets.service;

import com.campusverse.audit.service.AuditService;
import com.campusverse.budgets.dto.BudgetDto;
import com.campusverse.clubs.domain.Club;
import com.campusverse.collaboration.service.CollaborationAccessService;
import com.campusverse.identity.domain.User;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class BudgetService {

    private final JdbcTemplate jdbc;
    private final CollaborationAccessService access;
    private final AuditService audit;

    public List<BudgetDto> list(UUID clubId, UUID userId, UUID collegeId) {
        Club club = access.clubInCollege(clubId, collegeId);
        access.requireClubManager(club, userId, collegeId);
        return jdbc.query(baseQuery() + " WHERE b.college_id = ? AND b.club_id = ? " +
                        "ORDER BY b.created_at DESC",
                this::mapBudget, collegeId, clubId);
    }

    @Transactional
    public BudgetDto create(BudgetDto.CreateRequest request, UUID actorId, UUID collegeId) {
        User actor = access.activeUser(actorId, collegeId);
        Club club = access.clubInCollege(request.clubId(), collegeId);
        access.requireClubManager(club, actorId, collegeId);
        UUID id = jdbc.queryForObject(
                "INSERT INTO budget_requests (college_id, club_id, title, purpose, amount, requested_by) " +
                        "VALUES (?, ?, ?, ?, ?, ?) RETURNING id",
                UUID.class, collegeId, club.getId(), request.title().trim(),
                trimToNull(request.purpose()), request.amount(), actor.getId());
        audit.record(collegeId, actorId, "BUDGET_REQUEST", "BUDGET_REQUEST", id,
                Map.of("clubId", club.getId().toString(), "amount", request.amount().toPlainString()));
        return one(id, collegeId);
    }

    @Transactional
    public BudgetDto decide(UUID id, BudgetDto.DecisionRequest request,
                            UUID actorId, UUID collegeId) {
        BudgetDto budget = one(id, collegeId);
        access.requireCollegeAdmin(actorId, collegeId);
        if (!"PENDING".equals(budget.status())) {
            throw new IllegalStateException("This budget request has already been decided");
        }
        jdbc.update("UPDATE budget_requests SET status = ?, decision_note = ?, decided_by = ?, " +
                        "decided_at = NOW() WHERE id = ? AND college_id = ?",
                request.approve() ? "APPROVED" : "REJECTED", trimToNull(request.note()),
                actorId, id, collegeId);
        audit.record(collegeId, actorId, request.approve()
                        ? "BUDGET_APPROVE" : "BUDGET_REJECT",
                "BUDGET_REQUEST", id, Map.of("amount", budget.amount().toPlainString()));
        return one(id, collegeId);
    }

    public List<BudgetDto.ExpenseDto> expenses(UUID budgetId, UUID userId, UUID collegeId) {
        BudgetDto budget = one(budgetId, collegeId);
        access.requireClubManager(access.clubInCollege(budget.clubId(), collegeId), userId, collegeId);
        return jdbc.query(
                "SELECT e.id, e.budget_request_id, e.club_id, e.title, e.amount, e.incurred_on, " +
                        "e.receipt_url, e.recorded_by, u.display_name AS recorded_by_name, e.created_at " +
                        "FROM expenses e JOIN users u ON u.id = e.recorded_by " +
                        "WHERE e.budget_request_id = ? AND e.college_id = ? ORDER BY e.incurred_on DESC",
                this::mapExpense, budgetId, collegeId);
    }

    @Transactional
    public BudgetDto.ExpenseDto addExpense(UUID budgetId, BudgetDto.ExpenseRequest request,
                                           UUID actorId, UUID collegeId) {
        BudgetDto budget = one(budgetId, collegeId);
        Club club = access.clubInCollege(budget.clubId(), collegeId);
        access.requireClubManager(club, actorId, collegeId);
        if (!"APPROVED".equals(budget.status())) {
            throw new IllegalStateException("Expenses can only be recorded against an approved budget");
        }
        BigDecimal nextTotal = budget.spentAmount().add(request.amount());
        if (nextTotal.compareTo(budget.amount()) > 0) {
            throw new IllegalArgumentException("This expense exceeds the approved budget");
        }
        UUID id = jdbc.queryForObject(
                "INSERT INTO expenses (college_id, budget_request_id, club_id, title, amount, " +
                        "incurred_on, receipt_url, recorded_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?) RETURNING id",
                UUID.class, collegeId, budgetId, club.getId(), request.title().trim(),
                request.amount(), request.incurredOn() == null ? LocalDate.now() : request.incurredOn(),
                trimToNull(request.receiptUrl()), actorId);
        audit.record(collegeId, actorId, "EXPENSE_RECORD", "EXPENSE", id,
                Map.of("budgetId", budgetId.toString(), "amount", request.amount().toPlainString()));
        return expense(id, collegeId);
    }

    private BudgetDto one(UUID id, UUID collegeId) {
        return jdbc.query(baseQuery() + " WHERE b.id = ? AND b.college_id = ?",
                this::mapBudget, id, collegeId).stream().findFirst()
                .orElseThrow(() -> new EntityNotFoundException("Budget request not found"));
    }

    private String baseQuery() {
        return "SELECT b.id, b.club_id, c.name AS club_name, b.title, b.purpose, b.amount, " +
                "COALESCE((SELECT SUM(e.amount) FROM expenses e WHERE e.budget_request_id = b.id), 0) " +
                "AS spent_amount, b.status, b.requested_by, u.display_name AS requested_by_name, " +
                "b.decision_note, d.display_name AS decided_by_name, b.decided_at, b.created_at " +
                "FROM budget_requests b JOIN clubs c ON c.id = b.club_id " +
                "JOIN users u ON u.id = b.requested_by LEFT JOIN users d ON d.id = b.decided_by";
    }

    private BudgetDto mapBudget(ResultSet rs, int rowNum) throws SQLException {
        BigDecimal amount = rs.getBigDecimal("amount");
        BigDecimal spent = rs.getBigDecimal("spent_amount");
        return new BudgetDto(
                rs.getObject("id", UUID.class),
                rs.getObject("club_id", UUID.class),
                rs.getString("club_name"),
                rs.getString("title"),
                rs.getString("purpose"),
                amount,
                spent,
                amount.subtract(spent),
                rs.getString("status"),
                rs.getObject("requested_by", UUID.class),
                rs.getString("requested_by_name"),
                rs.getString("decision_note"),
                rs.getString("decided_by_name"),
                instant(rs.getTimestamp("decided_at")),
                instant(rs.getTimestamp("created_at")));
    }

    private BudgetDto.ExpenseDto expense(UUID id, UUID collegeId) {
        return jdbc.query(
                "SELECT e.id, e.budget_request_id, e.club_id, e.title, e.amount, e.incurred_on, " +
                        "e.receipt_url, e.recorded_by, u.display_name AS recorded_by_name, e.created_at " +
                        "FROM expenses e JOIN users u ON u.id = e.recorded_by " +
                        "WHERE e.id = ? AND e.college_id = ?",
                this::mapExpense, id, collegeId).stream().findFirst()
                .orElseThrow(() -> new EntityNotFoundException("Expense not found"));
    }

    private BudgetDto.ExpenseDto mapExpense(ResultSet rs, int rowNum) throws SQLException {
        return new BudgetDto.ExpenseDto(
                rs.getObject("id", UUID.class),
                rs.getObject("budget_request_id", UUID.class),
                rs.getObject("club_id", UUID.class),
                rs.getString("title"),
                rs.getBigDecimal("amount"),
                rs.getObject("incurred_on", LocalDate.class),
                rs.getString("receipt_url"),
                rs.getObject("recorded_by", UUID.class),
                rs.getString("recorded_by_name"),
                instant(rs.getTimestamp("created_at")));
    }

    private Instant instant(Timestamp value) {
        return value == null ? null : value.toInstant();
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
