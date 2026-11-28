package com.campusverse.passport.service;

import com.campusverse.clubs.domain.Club;
import com.campusverse.clubs.domain.ClubRole;
import com.campusverse.clubs.domain.Membership;
import com.campusverse.clubs.repository.MembershipRepository;
import com.campusverse.collaboration.service.CollaborationAccessService;
import com.campusverse.colleges.domain.College;
import com.campusverse.events.domain.Event;
import com.campusverse.events.domain.EventAttendance;
import com.campusverse.events.repository.EventAttendanceRepository;
import com.campusverse.identity.domain.User;
import com.campusverse.passport.dto.PassportContributionType;
import com.campusverse.task.domain.Task;
import com.campusverse.task.repository.TaskRepository;
import com.campusverse.volunteer.domain.VolunteerApplication;
import com.campusverse.volunteer.domain.VolunteerOpportunity;
import com.campusverse.volunteer.repository.VolunteerApplicationRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ContributionPassportServiceTest {

    @Mock MembershipRepository memberships;
    @Mock TaskRepository tasks;
    @Mock EventAttendanceRepository attendance;
    @Mock VolunteerApplicationRepository volunteerApplications;
    @Mock CollaborationAccessService access;

    ContributionPassportService service;

    UUID collegeId = UUID.randomUUID();
    UUID userId = UUID.randomUUID();
    College college;
    User student;
    Club codingClub;
    Club volunteerClub;

    @BeforeEach
    void setUp() {
        service = new ContributionPassportService(
                memberships, tasks, attendance, volunteerApplications, access);
        college = College.builder().id(collegeId).name("Demo College").build();
        student = User.builder()
                .id(userId)
                .collegeId(collegeId)
                .status(User.Status.ACTIVE)
                .displayName("Sam Student")
                .email("sam@demo.edu")
                .build();
        codingClub = Club.builder()
                .id(UUID.randomUUID())
                .college(college)
                .name("Coding Club")
                .status(Club.Status.ACTIVE)
                .build();
        volunteerClub = Club.builder()
                .id(UUID.randomUUID())
                .college(college)
                .name("Volunteer Society")
                .status(Club.Status.ACTIVE)
                .build();
    }

    @Test
    void passportContainsOnlyVerifiedActivityAndLeadership() {
        ClubRole officer = ClubRole.builder()
                .id(UUID.randomUUID())
                .name("OFFICER")
                .displayName("Club officer")
                .permissions("[\"MANAGE_MEMBERS\"]")
                .build();
        Membership leadership = Membership.builder()
                .id(UUID.randomUUID())
                .club(codingClub)
                .user(student)
                .role(officer)
                .status(Membership.Status.ACTIVE)
                .approvedAt(Instant.parse("2026-01-10T10:00:00Z"))
                .build();
        Membership member = Membership.builder()
                .id(UUID.randomUUID())
                .club(volunteerClub)
                .user(student)
                .status(Membership.Status.ACTIVE)
                .appliedAt(Instant.parse("2026-02-01T10:00:00Z"))
                .build();

        Event event = Event.builder()
                .id(UUID.randomUUID())
                .college(college)
                .primaryClub(codingClub)
                .title("Spring hackathon")
                .venue("Main hall")
                .startsAt(Instant.parse("2026-03-01T10:00:00Z"))
                .endsAt(Instant.parse("2026-03-01T18:00:00Z"))
                .build();
        EventAttendance attended = EventAttendance.builder()
                .id(UUID.randomUUID())
                .event(event)
                .user(student)
                .checkedInAt(Instant.parse("2026-03-01T10:05:00Z"))
                .build();

        Task completed = Task.builder()
                .id(UUID.randomUUID())
                .college(college)
                .club(codingClub)
                .assignedTo(student)
                .title("Publish workshop notes")
                .status(Task.Status.COMPLETED)
                .priority(Task.Priority.MEDIUM)
                .completedAt(Instant.parse("2026-04-01T12:00:00Z"))
                .build();

        VolunteerOpportunity opportunity = VolunteerOpportunity.builder()
                .id(UUID.randomUUID())
                .college(college)
                .club(volunteerClub)
                .title("Weekend park clean-up")
                .role("Team lead")
                .hoursCommitted(6)
                .build();
        VolunteerApplication approved = VolunteerApplication.builder()
                .id(UUID.randomUUID())
                .opportunity(opportunity)
                .volunteer(student)
                .status(VolunteerApplication.Status.APPROVED)
                .decidedAt(Instant.parse("2026-05-01T09:00:00Z"))
                .build();
        VolunteerApplication pending = VolunteerApplication.builder()
                .id(UUID.randomUUID())
                .opportunity(VolunteerOpportunity.builder()
                        .id(UUID.randomUUID())
                        .college(college)
                        .title("Unverified opportunity")
                        .hoursCommitted(20)
                        .build())
                .volunteer(student)
                .status(VolunteerApplication.Status.PENDING)
                .build();

        when(access.activeUser(userId, collegeId)).thenReturn(student);
        when(access.college(collegeId)).thenReturn(college);
        when(memberships.findByUserAndStatus(student, Membership.Status.ACTIVE))
                .thenReturn(List.of(leadership, member));
        when(tasks.findCompletedForUser(userId, collegeId, Task.Status.COMPLETED))
                .thenReturn(List.of(completed));
        when(attendance.findVerifiedForUser(userId, collegeId)).thenReturn(List.of(attended));
        when(volunteerApplications.findMine(userId, collegeId))
                .thenReturn(List.of(approved, pending));

        var passport = service.me(userId, collegeId);

        assertEquals("Demo College", passport.collegeName());
        assertEquals(1, passport.summary().verifiedEvents());
        assertEquals(1, passport.summary().completedTasks());
        assertEquals(1, passport.summary().volunteerPlacements());
        assertEquals(6, passport.summary().volunteerHours());
        assertEquals(2, passport.summary().activeClubs());
        assertEquals(1, passport.summary().leadershipRoles());
        assertEquals(2, passport.clubs().size());
        assertTrue(passport.clubs().stream().anyMatch(club -> club.leadership()));
        assertEquals(3, passport.timeline().size());
        assertEquals(PassportContributionType.VOLUNTEER_SERVICE, passport.timeline().get(0).type());
        assertEquals(PassportContributionType.TASK_COMPLETED, passport.timeline().get(1).type());
        assertEquals(PassportContributionType.EVENT_ATTENDANCE, passport.timeline().get(2).type());
    }

    @Test
    void inactiveUserCannotReadAPassport() {
        doThrow(new AccessDeniedException("Active membership in this college is required"))
                .when(access).activeUser(userId, collegeId);

        assertThrows(AccessDeniedException.class, () -> service.me(userId, collegeId));
        verifyNoInteractions(memberships, tasks, attendance, volunteerApplications);
    }
}
