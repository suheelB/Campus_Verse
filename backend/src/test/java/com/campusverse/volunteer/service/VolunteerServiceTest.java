package com.campusverse.volunteer.service;

import com.campusverse.audit.service.AuditService;
import com.campusverse.clubs.domain.Club;
import com.campusverse.collaboration.service.CollaborationAccessService;
import com.campusverse.colleges.domain.College;
import com.campusverse.identity.domain.User;
import com.campusverse.notifications.service.NotificationService;
import com.campusverse.volunteer.domain.VolunteerApplication;
import com.campusverse.volunteer.domain.VolunteerOpportunity;
import com.campusverse.volunteer.dto.ApplyRequest;
import com.campusverse.volunteer.repository.VolunteerApplicationRepository;
import com.campusverse.volunteer.repository.VolunteerOpportunityRepository;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;

import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class VolunteerServiceTest {

    @Mock VolunteerOpportunityRepository opportunities;
    @Mock VolunteerApplicationRepository applications;
    @Mock CollaborationAccessService access;
    @Mock NotificationService notifications;
    @Mock AuditService audit;

    VolunteerService service;

    UUID collegeId = UUID.randomUUID();
    UUID studentId = UUID.randomUUID();
    UUID hostId = UUID.randomUUID();
    College college;
    User student;
    User host;
    Club club;
    VolunteerOpportunity opportunity;

    @BeforeEach
    void setUp() {
        service = new VolunteerService(opportunities, applications, access, notifications, audit, new ObjectMapper());
        college = College.builder().id(collegeId).name("Demo College").build();
        student = User.builder().id(studentId).collegeId(collegeId).status(User.Status.ACTIVE)
                .displayName("Sam Student").email("sam@test.edu").build();
        host = User.builder().id(hostId).collegeId(collegeId).status(User.Status.ACTIVE)
                .displayName("Olive Officer").email("olive@test.edu").build();
        club = Club.builder().id(UUID.randomUUID()).name("Volunteers").college(college).build();
        opportunity = VolunteerOpportunity.builder()
                .id(UUID.randomUUID())
                .college(college)
                .club(club)
                .title("Park clean-up")
                .status(VolunteerOpportunity.Status.OPEN)
                .slots(3)
                .requiredSkills("[\"Teamwork\"]")
                .createdBy(host)
                .build();
    }

    @Test
    void duplicatePendingApplicationIsRejected() {
        when(access.activeUser(studentId, collegeId)).thenReturn(student);
        when(opportunities.findByIdAndCollege_Id(opportunity.getId(), collegeId)).thenReturn(Optional.of(opportunity));
        when(applications.findByOpportunity_IdAndVolunteer_Id(opportunity.getId(), studentId))
                .thenReturn(Optional.of(VolunteerApplication.builder()
                        .opportunity(opportunity).volunteer(student)
                        .status(VolunteerApplication.Status.PENDING).build()));

        assertThrows(IllegalStateException.class,
                () -> service.apply(opportunity.getId(), new ApplyRequest("I can help"), studentId, collegeId));
        verify(applications, never()).save(any());
    }

    @Test
    void fullOpportunityRefusesNewApplications() {
        opportunity.setSlots(1);
        when(access.activeUser(studentId, collegeId)).thenReturn(student);
        when(opportunities.findByIdAndCollege_Id(opportunity.getId(), collegeId)).thenReturn(Optional.of(opportunity));
        when(applications.countByOpportunity_IdAndStatus(opportunity.getId(), VolunteerApplication.Status.APPROVED))
                .thenReturn(1L);

        assertThrows(IllegalStateException.class,
                () -> service.apply(opportunity.getId(), new ApplyRequest(null), studentId, collegeId));
        verify(applications, never()).save(any());
    }

    @Test
    void applyCreatesPendingApplicationAndNotifiesHost() {
        when(access.activeUser(studentId, collegeId)).thenReturn(student);
        when(opportunities.findByIdAndCollege_Id(opportunity.getId(), collegeId)).thenReturn(Optional.of(opportunity));
        when(applications.findByOpportunity_IdAndVolunteer_Id(opportunity.getId(), studentId)).thenReturn(Optional.empty());
        when(applications.countByOpportunity_IdAndStatus(opportunity.getId(), VolunteerApplication.Status.APPROVED))
                .thenReturn(0L);
        when(applications.save(any(VolunteerApplication.class))).thenAnswer(invocation -> {
            VolunteerApplication saved = invocation.getArgument(0);
            saved.setId(UUID.randomUUID());
            return saved;
        });

        var dto = service.apply(opportunity.getId(), new ApplyRequest("Available Saturdays"), studentId, collegeId);

        assertEquals(VolunteerApplication.Status.PENDING, dto.status());
        assertEquals("Available Saturdays", dto.message());
        verify(notifications).createNotification(eq(host), eq("VOLUNTEER_APPLICATION"), any(), any(),
                eq("VOLUNTEER_OPPORTUNITY"), eq(opportunity.getId()), any());
        verify(audit).record(eq(collegeId), eq(studentId), eq("VOLUNTEER_APPLICATION_SUBMIT"),
                eq("VOLUNTEER_APPLICATION"), any(), any());
    }

    @Test
    void nonOfficerCannotDecideApplications() {
        VolunteerApplication application = VolunteerApplication.builder()
                .id(UUID.randomUUID()).opportunity(opportunity).volunteer(student)
                .status(VolunteerApplication.Status.PENDING).build();
        when(opportunities.findByIdAndCollege_Id(opportunity.getId(), collegeId)).thenReturn(Optional.of(opportunity));
        doThrow(new AccessDeniedException("Club officer permission required"))
                .when(access).requireClubManager(club, studentId, collegeId);

        assertThrows(AccessDeniedException.class,
                () -> service.decide(opportunity.getId(), application.getId(), true, null, studentId, collegeId));
        verify(applications, never()).save(any());
    }

    @Test
    void officerCanApprovePendingApplication() {
        VolunteerApplication application = VolunteerApplication.builder()
                .id(UUID.randomUUID()).opportunity(opportunity).volunteer(student)
                .status(VolunteerApplication.Status.PENDING).build();
        when(opportunities.findByIdAndCollege_Id(opportunity.getId(), collegeId)).thenReturn(Optional.of(opportunity));
        when(access.activeUser(hostId, collegeId)).thenReturn(host);
        when(applications.findByIdAndOpportunity_Id(application.getId(), opportunity.getId()))
                .thenReturn(Optional.of(application));
        when(applications.countByOpportunity_IdAndStatus(opportunity.getId(), VolunteerApplication.Status.APPROVED))
                .thenReturn(0L);
        when(applications.save(application)).thenReturn(application);

        var dto = service.decide(opportunity.getId(), application.getId(), true, "See you Saturday", hostId, collegeId);

        assertEquals(VolunteerApplication.Status.APPROVED, dto.status());
        assertNotNull(application.getDecidedAt());
        assertEquals("See you Saturday", application.getDecisionNote());
        verify(notifications).createNotification(eq(student), eq("VOLUNTEER_DECISION"), any(), any(),
                eq("VOLUNTEER_OPPORTUNITY"), eq(opportunity.getId()), any());
    }

    @Test
    void studentCanWithdrawOwnPendingApplication() {
        VolunteerApplication application = VolunteerApplication.builder()
                .id(UUID.randomUUID()).opportunity(opportunity).volunteer(student)
                .status(VolunteerApplication.Status.PENDING).build();
        when(access.activeUser(studentId, collegeId)).thenReturn(student);
        when(opportunities.findByIdAndCollege_Id(opportunity.getId(), collegeId)).thenReturn(Optional.of(opportunity));
        when(applications.findByOpportunity_IdAndVolunteer_Id(opportunity.getId(), studentId))
                .thenReturn(Optional.of(application));
        when(applications.save(application)).thenReturn(application);

        var dto = service.withdraw(opportunity.getId(), studentId, collegeId);

        assertEquals(VolunteerApplication.Status.WITHDRAWN, dto.status());
        verify(audit).record(eq(collegeId), eq(studentId), eq("VOLUNTEER_APPLICATION_WITHDRAW"),
                eq("VOLUNTEER_APPLICATION"), eq(application.getId()), any());
    }
}
