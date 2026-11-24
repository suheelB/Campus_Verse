package com.campusverse.collaboration.service;

import com.campusverse.clubs.domain.Club;
import com.campusverse.clubs.domain.Membership;
import com.campusverse.clubs.repository.ClubRepository;
import com.campusverse.clubs.repository.MembershipRepository;
import com.campusverse.collaboration.dto.CollaborationCapabilitiesDto;
import com.campusverse.colleges.domain.College;
import com.campusverse.colleges.repository.CollegeRepository;
import com.campusverse.identity.domain.User;
import com.campusverse.identity.repository.UserRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

/**
 * Shared college-scoping and club-officer checks for the P1 collaboration
 * features (tasks and volunteer opportunities).
 */
@Service
@RequiredArgsConstructor
public class CollaborationAccessService {

    private static final List<String> MANAGEMENT_PERMISSIONS =
            List.of("MANAGE_MEMBERS", "MANAGE_EVENTS");

    private final ClubRepository clubs;
    private final MembershipRepository memberships;
    private final UserRepository users;
    private final CollegeRepository colleges;
    private final JdbcTemplate jdbc;

    @Transactional(readOnly = true)
    public CollaborationCapabilitiesDto capabilities(UUID userId, UUID collegeId) {
        User actor = activeUser(userId, collegeId);
        boolean admin = isCollegeAdmin(userId, collegeId);
        List<Club> managed = admin
                ? clubs.findByCollegeAndStatus(actorCollege(actor), Club.Status.ACTIVE)
                : memberships.findByUserAndStatus(actor, Membership.Status.ACTIVE).stream()
                        .filter(this::canManageClub)
                        .map(Membership::getClub)
                        .filter(club -> club.getStatus() == Club.Status.ACTIVE)
                        .distinct()
                        .toList();
        return new CollaborationCapabilitiesDto(admin, managed.stream()
                .map(club -> new CollaborationCapabilitiesDto.ManagedClubDto(club.getId(), club.getName()))
                .toList());
    }

    public User activeUser(UUID userId, UUID collegeId) {
        if (userId == null) {
            throw new AccessDeniedException("Authentication is required");
        }
        User user = users.findById(userId)
                .orElseThrow(() -> new EntityNotFoundException("User not found"));
        if (!user.getCollegeId().equals(collegeId) || user.getStatus() != User.Status.ACTIVE) {
            throw new AccessDeniedException("Active membership in this college is required");
        }
        return user;
    }

    public College college(UUID collegeId) {
        return colleges.findById(collegeId)
                .orElseThrow(() -> new EntityNotFoundException("College not found"));
    }

    public Club club(UUID clubId) {
        return clubs.findById(clubId)
                .orElseThrow(() -> new EntityNotFoundException("Club not found"));
    }

    public Club clubInCollege(UUID clubId, UUID collegeId) {
        Club club = club(clubId);
        if (!club.getCollege().getId().equals(collegeId)) {
            throw new EntityNotFoundException("Club not found");
        }
        return club;
    }

    public boolean isCollegeAdmin(UUID userId, UUID collegeId) {
        if (userId == null) {
            return false;
        }
        Boolean authorized = jdbc.queryForObject(
                "SELECT EXISTS (SELECT 1 FROM platform_role_assignments " +
                        "WHERE user_id = ? AND ((role = 'COLLEGE_ADMIN' AND college_id = ?) " +
                        "OR role = 'PLATFORM_ADMIN'))",
                Boolean.class, userId, collegeId);
        return Boolean.TRUE.equals(authorized);
    }

    public void requireClubManager(Club club, UUID actorId, UUID collegeId) {
        if (isCollegeAdmin(actorId, collegeId)) {
            return;
        }
        User actor = activeUser(actorId, collegeId);
        if (club == null) {
            throw new AccessDeniedException("Only college administrators can manage college-wide items");
        }
        Membership membership = memberships.findByClubAndUser(club, actor).orElse(null);
        if (membership == null || membership.getStatus() != Membership.Status.ACTIVE
                || !canManageClub(membership)) {
            throw new AccessDeniedException("Club officer permission required");
        }
    }

    @Transactional(readOnly = true)
    public boolean isClubManager(Club club, UUID userId, UUID collegeId) {
        if (club == null || userId == null) {
            return false;
        }
        if (isCollegeAdmin(userId, collegeId)) {
            return true;
        }
        User actor = users.findById(userId).orElse(null);
        if (actor == null || !actor.getCollegeId().equals(collegeId)
                || actor.getStatus() != User.Status.ACTIVE) {
            return false;
        }
        return memberships.findByClubAndUser(club, actor)
                .filter(membership -> membership.getStatus() == Membership.Status.ACTIVE)
                .filter(this::canManageClub)
                .isPresent();
    }

    @Transactional(readOnly = true)
    public boolean isClubMember(Club club, User user) {
        if (club == null || user == null) {
            return false;
        }
        return memberships.findByClubAndUser(club, user)
                .filter(membership -> membership.getStatus() == Membership.Status.ACTIVE)
                .isPresent();
    }

    /**
     * Active officers of a club, used to notify the right people when another
     * club invites them to collaborate.
     */
    @Transactional(readOnly = true)
    public List<User> clubManagers(Club club) {
        return memberships.findByClubAndStatus(club, Membership.Status.ACTIVE).stream()
                .filter(this::canManageClub)
                .map(Membership::getUser)
                .filter(user -> user.getStatus() == User.Status.ACTIVE)
                .collect(java.util.stream.Collectors.toMap(
                        User::getId, user -> user, (first, second) -> first))
                .values().stream()
                .toList();
    }

    public void requireCollegeAdmin(UUID actorId, UUID collegeId) {
        activeUser(actorId, collegeId);
        if (!isCollegeAdmin(actorId, collegeId)) {
            throw new AccessDeniedException("College administrator permission required");
        }
    }

    /**
     * People a manager can assign work to: active members of the selected club,
     * or every active member of the college for a college-wide task.
     */
    @Transactional(readOnly = true)
    public List<User> assignableUsers(UUID clubId, UUID actorId, UUID collegeId) {
        if (clubId == null) {
            requireCollegeAdmin(actorId, collegeId);
            return users.findByCollegeIdAndStatus(collegeId, User.Status.ACTIVE);
        }
        Club club = clubInCollege(clubId, collegeId);
        requireClubManager(club, actorId, collegeId);
        return memberships.findByClubAndStatus(club, Membership.Status.ACTIVE).stream()
                .map(Membership::getUser)
                .filter(user -> user.getStatus() == User.Status.ACTIVE)
                .toList();
    }

    private boolean canManageClub(Membership membership) {
        if (membership.getRole() == null || membership.getRole().getPermissions() == null) {
            return false;
        }
        String permissions = membership.getRole().getPermissions();
        return MANAGEMENT_PERMISSIONS.stream().anyMatch(permissions::contains);
    }

    private College actorCollege(User actor) {
        return college(actor.getCollegeId());
    }
}
