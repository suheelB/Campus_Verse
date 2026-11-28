package com.campusverse.operations;

import com.campusverse.audit.service.AuditService;
import com.campusverse.budgets.dto.BudgetDto;
import com.campusverse.budgets.service.BudgetService;
import com.campusverse.certificates.dto.CertificateDto;
import com.campusverse.certificates.service.CertificateService;
import com.campusverse.clubs.domain.Club;
import com.campusverse.collaboration.service.CollaborationAccessService;
import com.campusverse.colleges.domain.College;
import com.campusverse.equipment.dto.EquipmentDto;
import com.campusverse.equipment.service.EquipmentService;
import com.campusverse.handover.dto.LeadershipHandoverDto;
import com.campusverse.handover.service.LeadershipHandoverService;
import com.campusverse.identity.domain.User;
import com.campusverse.memories.service.ClubMemoryService;
import com.campusverse.mentorship.dto.MentorshipOfferDto;
import com.campusverse.mentorship.service.MentorshipService;
import com.campusverse.sponsors.service.SponsorService;
import com.campusverse.venues.dto.VenueDto;
import com.campusverse.venues.service.VenueService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.AccessDeniedException;

import java.math.BigDecimal;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class P2OperationsAccessTest {

    @Mock JdbcTemplate jdbc;
    @Mock CollaborationAccessService access;
    @Mock AuditService audit;

    UUID collegeId = UUID.randomUUID();
    UUID actorId = UUID.randomUUID();
    UUID recipientId = UUID.randomUUID();
    UUID clubId = UUID.randomUUID();
    College college;
    User actor;
    User recipient;
    Club club;

    @BeforeEach
    void setUp() {
        college = College.builder().id(collegeId).name("Demo College").build();
        actor = User.builder().id(actorId).collegeId(collegeId).status(User.Status.ACTIVE)
                .displayName("Alex Actor").email("alex@demo.edu").build();
        recipient = User.builder().id(recipientId).collegeId(collegeId).status(User.Status.ACTIVE)
                .displayName("Sam Student").email("sam@demo.edu").build();
        club = Club.builder().id(clubId).college(college).name("Coding Club")
                .status(Club.Status.ACTIVE).build();
    }

    @Test
    void onlyClubManagersCanIssueClubCertificates() {
        when(access.activeUser(actorId, collegeId)).thenReturn(actor);
        when(access.activeUser(recipientId, collegeId)).thenReturn(recipient);
        when(access.clubInCollege(clubId, collegeId)).thenReturn(club);
        doThrow(new AccessDeniedException("Club officer permission required"))
                .when(access).requireClubManager(club, actorId, collegeId);

        CertificateService service = new CertificateService(jdbc, access, audit);

        assertThrows(AccessDeniedException.class, () -> service.issue(
                new CertificateDto.IssueRequest(clubId, recipientId, "Service award", null),
                actorId, collegeId));
        verifyNoInteractions(jdbc);
    }

    @Test
    void onlyClubMembersCanReadTheMemoryVault() {
        when(access.clubInCollege(clubId, collegeId)).thenReturn(club);
        when(access.activeUser(actorId, collegeId)).thenReturn(actor);
        when(access.isCollegeAdmin(actorId, collegeId)).thenReturn(false);
        when(access.isClubMember(club, actor)).thenReturn(false);

        ClubMemoryService service = new ClubMemoryService(jdbc, access, audit);

        assertThrows(AccessDeniedException.class, () -> service.list(clubId, actorId, collegeId));
        verifyNoInteractions(jdbc);
    }

    @Test
    void onlyManagersCanCreateHandovers() {
        when(access.activeUser(actorId, collegeId)).thenReturn(actor);
        when(access.clubInCollege(clubId, collegeId)).thenReturn(club);
        doThrow(new AccessDeniedException("Club officer permission required"))
                .when(access).requireClubManager(club, actorId, collegeId);

        LeadershipHandoverService service = new LeadershipHandoverService(jdbc, access, audit);

        assertThrows(AccessDeniedException.class, () -> service.create(
                new LeadershipHandoverDto.CreateRequest(clubId, "Transition", null, null, null, null, null),
                actorId, collegeId));
        verifyNoInteractions(jdbc);
    }

    @Test
    void onlyCollegeAdminsCanCreateVenues() {
        doThrow(new AccessDeniedException("College administrator permission required"))
                .when(access).requireCollegeAdmin(actorId, collegeId);

        VenueService service = new VenueService(jdbc, access, audit);

        assertThrows(AccessDeniedException.class, () -> service.create(
                new VenueDto.CreateRequest("Main hall", null, null, 100), actorId, collegeId));
        verifyNoInteractions(jdbc);
    }

    @Test
    void onlyCollegeAdminsCanCreateCollegeWideEquipment() {
        when(access.activeUser(actorId, collegeId)).thenReturn(actor);
        doThrow(new AccessDeniedException("College administrator permission required"))
                .when(access).requireCollegeAdmin(actorId, collegeId);

        EquipmentService service = new EquipmentService(jdbc, access, audit);

        assertThrows(AccessDeniedException.class, () -> service.create(
                new EquipmentDto.CreateRequest(null, "Projector", "AV", null, 2),
                actorId, collegeId));
        verifyNoInteractions(jdbc);
    }

    @Test
    void onlyManagersCanRequestBudgets() {
        when(access.activeUser(actorId, collegeId)).thenReturn(actor);
        when(access.clubInCollege(clubId, collegeId)).thenReturn(club);
        doThrow(new AccessDeniedException("Club officer permission required"))
                .when(access).requireClubManager(club, actorId, collegeId);

        BudgetService service = new BudgetService(jdbc, access, audit);

        assertThrows(AccessDeniedException.class, () -> service.create(
                new BudgetDto.CreateRequest(clubId, "Hackathon", null, BigDecimal.TEN),
                actorId, collegeId));
        verifyNoInteractions(jdbc);
    }

    @Test
    void sponsorDataIsManagerOnly() {
        when(access.clubInCollege(clubId, collegeId)).thenReturn(club);
        doThrow(new AccessDeniedException("Club officer permission required"))
                .when(access).requireClubManager(club, actorId, collegeId);

        SponsorService service = new SponsorService(jdbc, access, audit);

        assertThrows(AccessDeniedException.class, () -> service.list(clubId, actorId, collegeId));
        verifyNoInteractions(jdbc);
    }

    @Test
    void mentorCannotHoldTwoOpenOffers() {
        when(access.activeUser(actorId, collegeId)).thenReturn(actor);
        when(jdbc.queryForObject(anyString(), eq(Long.class), any())).thenReturn(1L);

        MentorshipService service = new MentorshipService(jdbc, access, audit);

        assertThrows(IllegalStateException.class, () -> service.createOffer(
                new MentorshipOfferDto.CreateRequest("Robotics", null, 2), actorId, collegeId));
    }
}
