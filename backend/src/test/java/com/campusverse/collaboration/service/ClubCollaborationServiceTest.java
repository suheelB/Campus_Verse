package com.campusverse.collaboration.service;

import com.campusverse.audit.service.AuditService;
import com.campusverse.clubs.domain.Club;
import com.campusverse.clubs.repository.ClubRepository;
import com.campusverse.collaboration.domain.ClubCollaboration;
import com.campusverse.collaboration.dto.InviteClubRequest;
import com.campusverse.collaboration.repository.ClubCollaborationRepository;
import com.campusverse.colleges.domain.College;
import com.campusverse.events.domain.Event;
import com.campusverse.events.repository.EventRepository;
import com.campusverse.identity.domain.User;
import com.campusverse.notifications.service.NotificationService;
import com.campusverse.task.repository.TaskRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ClubCollaborationServiceTest {

    @Mock ClubCollaborationRepository collaborations;
    @Mock ClubRepository clubs;
    @Mock EventRepository events;
    @Mock TaskRepository tasks;
    @Mock CollaborationAccessService access;
    @Mock NotificationService notifications;
    @Mock AuditService audit;

    ClubCollaborationService service;

    UUID collegeId = UUID.randomUUID();
    UUID eventId = UUID.randomUUID();
    UUID actorId = UUID.randomUUID();
    UUID partnerOfficerId = UUID.randomUUID();

    College college;
    Club hostClub;
    Club partnerClub;
    User actor;
    User partnerOfficer;
    Event event;

    @BeforeEach
    void setUp() {
        service = new ClubCollaborationService(collaborations, clubs, events, tasks, access, notifications, audit);

        college = College.builder().id(collegeId).name("Campus College").build();
        hostClub = Club.builder().id(UUID.randomUUID()).name("Coding Club").college(college)
                .status(Club.Status.ACTIVE).build();
        partnerClub = Club.builder().id(UUID.randomUUID()).name("Design Guild").college(college)
                .status(Club.Status.ACTIVE).build();
        actor = User.builder().id(actorId).collegeId(collegeId).status(User.Status.ACTIVE)
                .displayName("Alice Officer").build();
        partnerOfficer = User.builder().id(partnerOfficerId).collegeId(collegeId)
                .status(User.Status.ACTIVE).displayName("Dana Designer").build();
        event = Event.builder()
                .id(eventId)
                .college(college)
                .primaryClub(hostClub)
                .title("Hackathon 2026")
                .description("Build something")
                .status(Event.Status.PUBLISHED)
                .startsAt(Instant.now().plusSeconds(86_400))
                .endsAt(Instant.now().plusSeconds(172_800))
                .createdBy(actor)
                .build();
    }

    @Test
    void hostOfficerInvitesPartnerClubAndNotifiesItsOfficers() {
        when(access.activeUser(actorId, collegeId)).thenReturn(actor);
        when(access.college(collegeId)).thenReturn(college);
        when(events.findByIdAndCollegeId(eventId, collegeId)).thenReturn(Optional.of(event));
        when(access.clubInCollege(partnerClub.getId(), collegeId)).thenReturn(partnerClub);
        when(collaborations.findByResourceTypeAndResourceIdAndPartnerClub_Id(
                ClubCollaboration.ResourceType.EVENT, eventId, partnerClub.getId())).thenReturn(Optional.empty());
        when(collaborations.save(any(ClubCollaboration.class))).thenAnswer(invocation -> {
            ClubCollaboration saved = invocation.getArgument(0);
            saved.setId(UUID.randomUUID());
            return saved;
        });
        when(access.clubManagers(partnerClub)).thenReturn(List.of(partnerOfficer));

        var dto = service.invite(new InviteClubRequest(
                ClubCollaboration.ResourceType.EVENT, eventId, partnerClub.getId(), "Join us"), actorId, collegeId);

        assertEquals(ClubCollaboration.Status.INVITED, dto.status());
        assertEquals(partnerClub.getId(), dto.partnerClubId());
        assertEquals("Hackathon 2026", dto.resourceTitle());
        verify(access).requireClubManager(hostClub, actorId, collegeId);
        verify(notifications).createNotification(eq(partnerOfficer), eq("COLLABORATION_INVITE"), anyString(),
                anyString(), eq("EVENT"), eq(eventId), any());
    }

    @Test
    void clubCannotInviteItself() {
        when(access.activeUser(actorId, collegeId)).thenReturn(actor);
        when(events.findByIdAndCollegeId(eventId, collegeId)).thenReturn(Optional.of(event));
        when(access.clubInCollege(hostClub.getId(), collegeId)).thenReturn(hostClub);

        assertThrows(IllegalArgumentException.class, () -> service.invite(new InviteClubRequest(
                ClubCollaboration.ResourceType.EVENT, eventId, hostClub.getId(), null), actorId, collegeId));
        verify(collaborations, never()).save(any());
    }

    @Test
    void partnerOfficerAcceptsInvitationAndHostIsNotified() {
        ClubCollaboration invitation = ClubCollaboration.builder()
                .id(UUID.randomUUID())
                .college(college)
                .resourceType(ClubCollaboration.ResourceType.EVENT)
                .resourceId(eventId)
                .hostClub(hostClub)
                .partnerClub(partnerClub)
                .status(ClubCollaboration.Status.INVITED)
                .invitedBy(actor)
                .build();

        when(collaborations.findById(invitation.getId())).thenReturn(Optional.of(invitation));
        when(access.activeUser(partnerOfficerId, collegeId)).thenReturn(partnerOfficer);
        when(access.isClubManager(partnerClub, partnerOfficerId, collegeId)).thenReturn(true);
        when(collaborations.save(invitation)).thenReturn(invitation);
        when(events.findByIdAndCollegeId(eventId, collegeId)).thenReturn(Optional.of(event));
        when(access.clubManagers(hostClub)).thenReturn(List.of(actor));

        var dto = service.respond(invitation.getId(), true, partnerOfficerId, collegeId);

        assertEquals(ClubCollaboration.Status.ACCEPTED, dto.status());
        assertEquals(partnerOfficerId, dto.respondedById());
        verify(notifications).createNotification(eq(actor), eq("COLLABORATION_ACCEPTED"), anyString(),
                anyString(), eq("EVENT"), eq(eventId), any());
    }

    @Test
    void nonPartnerOfficerCannotRespond() {
        ClubCollaboration invitation = ClubCollaboration.builder()
                .id(UUID.randomUUID())
                .college(college)
                .resourceType(ClubCollaboration.ResourceType.EVENT)
                .resourceId(eventId)
                .hostClub(hostClub)
                .partnerClub(partnerClub)
                .status(ClubCollaboration.Status.INVITED)
                .build();

        when(collaborations.findById(invitation.getId())).thenReturn(Optional.of(invitation));
        when(access.activeUser(actorId, collegeId)).thenReturn(actor);
        when(access.isClubManager(partnerClub, actorId, collegeId)).thenReturn(false);

        assertThrows(AccessDeniedException.class,
                () -> service.respond(invitation.getId(), true, actorId, collegeId));
        verify(collaborations, never()).save(any());
    }

    @Test
    void acceptedPartnerOfficerCanManageSharedResource() {
        ClubCollaboration accepted = ClubCollaboration.builder()
                .id(UUID.randomUUID())
                .college(college)
                .resourceType(ClubCollaboration.ResourceType.EVENT)
                .resourceId(eventId)
                .hostClub(hostClub)
                .partnerClub(partnerClub)
                .status(ClubCollaboration.Status.ACCEPTED)
                .build();

        when(access.isCollegeAdmin(actorId, collegeId)).thenReturn(false);
        when(access.isClubManager(hostClub, actorId, collegeId)).thenReturn(false);
        when(collaborations.findByResourceTypeAndResourceIdAndStatusIn(
                ClubCollaboration.ResourceType.EVENT, eventId,
                java.util.Set.of(ClubCollaboration.Status.ACCEPTED))).thenReturn(List.of(accepted));
        when(access.isClubManager(partnerClub, actorId, collegeId)).thenReturn(true);

        assertTrue(service.canManage(ClubCollaboration.ResourceType.EVENT, eventId, hostClub, actorId, collegeId));
    }
}
