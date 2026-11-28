package com.campusverse.passport.service;

import com.campusverse.clubs.domain.Club;
import com.campusverse.clubs.domain.Membership;
import com.campusverse.clubs.repository.MembershipRepository;
import com.campusverse.collaboration.service.CollaborationAccessService;
import com.campusverse.colleges.domain.College;
import com.campusverse.events.domain.EventAttendance;
import com.campusverse.events.repository.EventAttendanceRepository;
import com.campusverse.identity.domain.User;
import com.campusverse.passport.dto.ContributionPassportDto;
import com.campusverse.passport.dto.PassportClubDto;
import com.campusverse.passport.dto.PassportContributionDto;
import com.campusverse.passport.dto.PassportContributionType;
import com.campusverse.passport.dto.PassportSummaryDto;
import com.campusverse.task.domain.Task;
import com.campusverse.task.repository.TaskRepository;
import com.campusverse.volunteer.domain.VolunteerApplication;
import com.campusverse.volunteer.repository.VolunteerApplicationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ContributionPassportService {

    private static final List<String> LEADERSHIP_PERMISSIONS =
            List.of("MANAGE_MEMBERS", "MANAGE_EVENTS");

    private final MembershipRepository memberships;
    private final TaskRepository tasks;
    private final EventAttendanceRepository attendance;
    private final VolunteerApplicationRepository volunteerApplications;
    private final CollaborationAccessService access;

    /**
     * The passport is a projection, not an editable profile: every entry is
     * backed by an attendance record, completed task, approved volunteer
     * placement, or active club role.
     */
    public ContributionPassportDto me(UUID userId, UUID collegeId) {
        User user = access.activeUser(userId, collegeId);
        College college = access.college(collegeId);

        List<Membership> activeMemberships = memberships
                .findByUserAndStatus(user, Membership.Status.ACTIVE).stream()
                .filter(membership -> membership.getClub().getCollege().getId().equals(collegeId))
                .filter(membership -> membership.getClub().getStatus() == Club.Status.ACTIVE)
                .toList();

        List<PassportClubDto> clubs = activeMemberships.stream()
                .map(this::toClubDto)
                .toList();
        long leadershipRoles = clubs.stream().filter(PassportClubDto::leadership).count();

        List<Task> completedTasks = tasks.findCompletedForUser(
                userId, collegeId, Task.Status.COMPLETED);
        List<EventAttendance> attendedEvents = attendance.findVerifiedForUser(userId, collegeId);
        List<VolunteerApplication> approvedVolunteering = volunteerApplications
                .findMine(userId, collegeId).stream()
                .filter(application -> application.getStatus() == VolunteerApplication.Status.APPROVED)
                .toList();

        int volunteerHours = approvedVolunteering.stream()
                .map(VolunteerApplication::getOpportunity)
                .map(opportunity -> opportunity.getHoursCommitted() == null ? 0 : opportunity.getHoursCommitted())
                .reduce(0, Integer::sum);

        List<PassportContributionDto> timeline = new ArrayList<>();
        attendedEvents.forEach(record -> timeline.add(new PassportContributionDto(
                PassportContributionType.EVENT_ATTENDANCE,
                record.getEvent().getId(),
                record.getEvent().getTitle(),
                record.getEvent().getPrimaryClub().getName(),
                record.getCheckedInAt(),
                null,
                record.getEvent().getVenue())));
        completedTasks.forEach(task -> timeline.add(new PassportContributionDto(
                PassportContributionType.TASK_COMPLETED,
                task.getId(),
                task.getTitle(),
                task.getClub() == null ? "College-wide" : task.getClub().getName(),
                task.getCompletedAt() == null ? task.getUpdatedAt() : task.getCompletedAt(),
                null,
                task.getPriority() == null ? null : task.getPriority().name())));
        approvedVolunteering.forEach(application -> timeline.add(new PassportContributionDto(
                PassportContributionType.VOLUNTEER_SERVICE,
                application.getOpportunity().getId(),
                application.getOpportunity().getTitle(),
                application.getOpportunity().getClub() == null
                        ? "College-wide"
                        : application.getOpportunity().getClub().getName(),
                application.getDecidedAt() == null ? application.getAppliedAt() : application.getDecidedAt(),
                application.getOpportunity().getHoursCommitted(),
                application.getOpportunity().getRole())));

        timeline.sort(Comparator.comparing(
                PassportContributionDto::occurredAt,
                Comparator.nullsLast(Comparator.reverseOrder())));

        return new ContributionPassportDto(
                user.getId(),
                user.getDisplayName(),
                user.getEmail(),
                college.getId(),
                college.getName(),
                Instant.now(),
                new PassportSummaryDto(
                        attendedEvents.size(),
                        completedTasks.size(),
                        approvedVolunteering.size(),
                        volunteerHours,
                        clubs.size(),
                        leadershipRoles),
                clubs,
                timeline);
    }

    private PassportClubDto toClubDto(Membership membership) {
        String roleName = "Member";
        boolean leadership = false;
        if (membership.getRole() != null) {
            roleName = membership.getRole().getDisplayName() == null
                    ? membership.getRole().getName()
                    : membership.getRole().getDisplayName();
            String permissions = membership.getRole().getPermissions();
            leadership = permissions != null
                    && LEADERSHIP_PERMISSIONS.stream().anyMatch(permissions::contains);
        }
        Instant joinedAt = membership.getApprovedAt() == null
                ? membership.getAppliedAt()
                : membership.getApprovedAt();
        return new PassportClubDto(
                membership.getClub().getId(),
                membership.getClub().getName(),
                roleName,
                leadership,
                joinedAt);
    }
}
