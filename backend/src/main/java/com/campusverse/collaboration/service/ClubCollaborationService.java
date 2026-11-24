package com.campusverse.collaboration.service;

import com.campusverse.audit.service.AuditService;
import com.campusverse.clubs.domain.Club;
import com.campusverse.clubs.repository.ClubRepository;
import com.campusverse.collaboration.domain.ClubCollaboration;
import com.campusverse.collaboration.dto.ClubCollaborationDto;
import com.campusverse.collaboration.dto.CollaborationPartnerDto;
import com.campusverse.collaboration.dto.InvitableClubDto;
import com.campusverse.collaboration.dto.InviteClubRequest;
import com.campusverse.collaboration.repository.ClubCollaborationRepository;
import com.campusverse.events.domain.Event;
import com.campusverse.events.repository.EventRepository;
import com.campusverse.identity.domain.User;
import com.campusverse.notifications.service.NotificationService;
import com.campusverse.task.domain.Task;
import com.campusverse.task.repository.TaskRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Cross-club event and project collaboration: host clubs invite partner clubs,
 * partner officers accept or decline, and accepted partners gain shared
 * management access to the resource.
 */
@Service
@RequiredArgsConstructor
@Transactional
public class ClubCollaborationService {

    private static final Set<ClubCollaboration.Status> ACTIVE_PARTNERSHIPS =
            Set.of(ClubCollaboration.Status.ACCEPTED);
    private static final Set<ClubCollaboration.Status> OPEN_OR_ACTIVE =
            Set.of(ClubCollaboration.Status.INVITED, ClubCollaboration.Status.ACCEPTED);

    private final ClubCollaborationRepository collaborations;
    private final ClubRepository clubs;
    private final EventRepository events;
    private final TaskRepository tasks;
    private final CollaborationAccessService access;
    private final NotificationService notifications;
    private final AuditService audit;

    public ClubCollaborationDto invite(InviteClubRequest request, UUID actorId, UUID collegeId) {
        User actor = access.activeUser(actorId, collegeId);
        Resource resource = resource(collegeId, request.resourceType(), request.resourceId());
        access.requireClubManager(resource.hostClub(), actorId, collegeId);

        Club partner = access.clubInCollege(request.partnerClubId(), collegeId);
        if (partner.getStatus() != Club.Status.ACTIVE) {
            throw new IllegalArgumentException("Only active clubs can collaborate");
        }
        if (partner.getId().equals(resource.hostClub().getId())) {
            throw new IllegalArgumentException("A club cannot partner with itself");
        }

        ClubCollaboration existing = collaborations
                .findByResourceTypeAndResourceIdAndPartnerClub_Id(
                        request.resourceType(), request.resourceId(), partner.getId())
                .orElse(null);
        if (existing != null && OPEN_OR_ACTIVE.contains(existing.getStatus())) {
            throw new IllegalStateException("This club is already invited to the " + label(request.resourceType()));
        }

        ClubCollaboration collaboration = existing != null ? existing : ClubCollaboration.builder()
                .college(access.college(collegeId))
                .resourceType(request.resourceType())
                .resourceId(request.resourceId())
                .hostClub(resource.hostClub())
                .partnerClub(partner)
                .build();

        collaboration.setStatus(ClubCollaboration.Status.INVITED);
        collaboration.setMessage(trimToNull(request.message()));
        collaboration.setInvitedBy(actor);
        collaboration.setInvitedAt(Instant.now());
        collaboration.setRespondedBy(null);
        collaboration.setRespondedAt(null);
        ClubCollaboration saved = collaborations.save(collaboration);

        for (User manager : access.clubManagers(partner)) {
            notifications.createNotification(manager, "COLLABORATION_INVITE", "Collaboration invitation",
                    resource.hostClub().getName() + " invited " + partner.getName() + " to collaborate on \""
                            + resource.title() + "\".",
                    request.resourceType().name(), request.resourceId(), null);
        }

        audit.record(collegeId, actorId, "COLLABORATION_INVITE", "CLUB_COLLABORATION", saved.getId(),
                Map.of("resourceType", request.resourceType().name(),
                        "resourceId", request.resourceId().toString(),
                        "partnerClubId", partner.getId().toString()));
        return toDto(saved);
    }

    public ClubCollaborationDto respond(UUID collaborationId, boolean accept, UUID actorId, UUID collegeId) {
        ClubCollaboration collaboration = collaboration(collaborationId, collegeId);
        if (collaboration.getStatus() != ClubCollaboration.Status.INVITED) {
            throw new IllegalStateException("This collaboration invitation is no longer open");
        }
        User actor = access.activeUser(actorId, collegeId);
        if (!access.isClubManager(collaboration.getPartnerClub(), actorId, collegeId)) {
            throw new AccessDeniedException("Only partner club officers can respond to this invitation");
        }

        collaboration.setStatus(accept ? ClubCollaboration.Status.ACCEPTED : ClubCollaboration.Status.DECLINED);
        collaboration.setRespondedBy(actor);
        collaboration.setRespondedAt(Instant.now());
        ClubCollaboration saved = collaborations.save(collaboration);

        Resource resource = resource(collegeId, collaboration.getResourceType(), collaboration.getResourceId());
        String body = collaboration.getPartnerClub().getName()
                + (accept ? " accepted" : " declined")
                + " the collaboration on \"" + resource.title() + "\".";
        for (User manager : access.clubManagers(collaboration.getHostClub())) {
            notifications.createNotification(manager,
                    accept ? "COLLABORATION_ACCEPTED" : "COLLABORATION_DECLINED",
                    accept ? "Collaboration accepted" : "Collaboration declined",
                    body, collaboration.getResourceType().name(), collaboration.getResourceId(), null);
        }

        audit.record(collegeId, actorId,
                accept ? "COLLABORATION_ACCEPT" : "COLLABORATION_DECLINE",
                "CLUB_COLLABORATION", saved.getId(),
                Map.of("resourceType", collaboration.getResourceType().name(),
                        "resourceId", collaboration.getResourceId().toString()));
        return toDto(saved);
    }

    public void revoke(UUID collaborationId, UUID actorId, UUID collegeId) {
        ClubCollaboration collaboration = collaboration(collaborationId, collegeId);
        if (!OPEN_OR_ACTIVE.contains(collaboration.getStatus())) {
            throw new IllegalStateException("This collaboration is already closed");
        }
        access.requireClubManager(collaboration.getHostClub(), actorId, collegeId);

        collaboration.setStatus(ClubCollaboration.Status.REMOVED);
        collaborations.save(collaboration);

        Resource resource = resource(collegeId, collaboration.getResourceType(), collaboration.getResourceId());
        for (User manager : access.clubManagers(collaboration.getPartnerClub())) {
            notifications.createNotification(manager, "COLLABORATION_REMOVED", "Collaboration ended",
                    collaboration.getHostClub().getName() + " ended the collaboration on \""
                            + resource.title() + "\".",
                    collaboration.getResourceType().name(), collaboration.getResourceId(), null);
        }

        audit.record(collegeId, actorId, "COLLABORATION_REVOKE", "CLUB_COLLABORATION", collaboration.getId(),
                Map.of("resourceType", collaboration.getResourceType().name(),
                        "resourceId", collaboration.getResourceId().toString()));
    }

    @Transactional(readOnly = true)
    public List<ClubCollaborationDto> invitationsFor(UUID actorId, UUID collegeId) {
        access.activeUser(actorId, collegeId);
        return access.capabilities(actorId, collegeId).managedClubs().stream()
                .flatMap(club -> collaborations
                        .findByPartnerClub_IdAndStatusInOrderByCreatedAtDesc(club.id(), OPEN_OR_ACTIVE)
                        .stream())
                .sorted(Comparator.comparing(ClubCollaboration::getCreatedAt).reversed())
                .map(this::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<InvitableClubDto> invitableClubs(ClubCollaboration.ResourceType resourceType, UUID resourceId,
                                                 UUID actorId, UUID collegeId) {
        access.activeUser(actorId, collegeId);
        Resource resource = resource(collegeId, resourceType, resourceId);
        access.requireClubManager(resource.hostClub(), actorId, collegeId);

        Set<UUID> alreadyInvited = collaborations
                .findByResourceTypeAndResourceIdAndStatusIn(resourceType, resourceId, OPEN_OR_ACTIVE).stream()
                .map(collaboration -> collaboration.getPartnerClub().getId())
                .collect(Collectors.toSet());

        return clubs.findByCollegeAndStatusOrderByCreatedAtDesc(access.college(collegeId), Club.Status.ACTIVE).stream()
                .filter(club -> !club.getId().equals(resource.hostClub().getId()))
                .filter(club -> !alreadyInvited.contains(club.getId()))
                .map(club -> new InvitableClubDto(club.getId(), club.getName()))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<CollaborationPartnerDto> partners(ClubCollaboration.ResourceType resourceType, UUID resourceId) {
        return collaborations.findByResourceTypeAndResourceIdAndStatusIn(resourceType, resourceId, ACTIVE_PARTNERSHIPS)
                .stream()
                .map(collaboration -> new CollaborationPartnerDto(
                        collaboration.getId(),
                        collaboration.getPartnerClub().getId(),
                        collaboration.getPartnerClub().getName(),
                        collaboration.getStatus()))
                .toList();
    }

    /**
     * Every non-removed partner, so managers can see pending invitations too.
     */
    @Transactional(readOnly = true)
    public List<CollaborationPartnerDto> visiblePartners(ClubCollaboration.ResourceType resourceType, UUID resourceId) {
        return collaborations
                .findByResourceTypeAndResourceIdAndStatusNotOrderByCreatedAtAsc(
                        resourceType, resourceId, ClubCollaboration.Status.REMOVED)
                .stream()
                .map(collaboration -> new CollaborationPartnerDto(
                        collaboration.getId(),
                        collaboration.getPartnerClub().getId(),
                        collaboration.getPartnerClub().getName(),
                        collaboration.getStatus()))
                .toList();
    }

    /**
     * Pending and accepted partners for managers of the host or partner clubs.
     */
    @Transactional(readOnly = true)
    public List<CollaborationPartnerDto> managedPartners(ClubCollaboration.ResourceType resourceType, UUID resourceId,
                                                         UUID actorId, UUID collegeId) {
        Resource resource = resource(collegeId, resourceType, resourceId);
        if (!canManage(resourceType, resourceId, resource.hostClub(), actorId, collegeId)) {
            throw new AccessDeniedException("Only event or project managers can view collaboration details");
        }
        return visiblePartners(resourceType, resourceId);
    }

    @Transactional(readOnly = true)
    public boolean canManage(ClubCollaboration.ResourceType resourceType, UUID resourceId, Club hostClub,
                             UUID actorId, UUID collegeId) {
        if (actorId == null) {
            return false;
        }
        if (access.isCollegeAdmin(actorId, collegeId)) {
            return true;
        }
        if (hostClub != null && access.isClubManager(hostClub, actorId, collegeId)) {
            return true;
        }
        return collaborations.findByResourceTypeAndResourceIdAndStatusIn(
                        resourceType, resourceId, ACTIVE_PARTNERSHIPS).stream()
                .anyMatch(collaboration -> access.isClubManager(
                        collaboration.getPartnerClub(), actorId, collegeId));
    }

    /**
     * Projects (tasks) that partner clubs have accepted a share on.
     */
    @Transactional(readOnly = true)
    public List<UUID> sharedTaskIds(UUID partnerClubId, UUID actorId, UUID collegeId) {
        Club club = access.clubInCollege(partnerClubId, collegeId);
        access.requireClubManager(club, actorId, collegeId);
        return collaborations.findByPartnerClub_IdAndResourceTypeAndStatusIn(
                        partnerClubId, ClubCollaboration.ResourceType.TASK, ACTIVE_PARTNERSHIPS).stream()
                .map(ClubCollaboration::getResourceId)
                .distinct()
                .toList();
    }

    private ClubCollaboration collaboration(UUID collaborationId, UUID collegeId) {
        ClubCollaboration collaboration = collaborations.findById(collaborationId)
                .orElseThrow(() -> new EntityNotFoundException("Collaboration not found"));
        if (!collaboration.getCollege().getId().equals(collegeId)) {
            throw new EntityNotFoundException("Collaboration not found");
        }
        return collaboration;
    }

    private ClubCollaborationDto toDto(ClubCollaboration collaboration) {
        Resource resource = resource(collaboration.getCollege().getId(),
                collaboration.getResourceType(), collaboration.getResourceId());
        return new ClubCollaborationDto(
                collaboration.getId(),
                collaboration.getResourceType(),
                collaboration.getResourceId(),
                resource.title(),
                collaboration.getHostClub().getId(),
                collaboration.getHostClub().getName(),
                collaboration.getPartnerClub().getId(),
                collaboration.getPartnerClub().getName(),
                collaboration.getStatus(),
                collaboration.getMessage(),
                collaboration.getInvitedBy() == null ? null : collaboration.getInvitedBy().getId(),
                collaboration.getInvitedBy() == null ? null : collaboration.getInvitedBy().getDisplayName(),
                collaboration.getInvitedAt(),
                collaboration.getRespondedBy() == null ? null : collaboration.getRespondedBy().getId(),
                collaboration.getRespondedBy() == null ? null : collaboration.getRespondedBy().getDisplayName(),
                collaboration.getRespondedAt(),
                collaboration.getCreatedAt());
    }

    private Resource resource(UUID collegeId, ClubCollaboration.ResourceType resourceType, UUID resourceId) {
        if (resourceType == ClubCollaboration.ResourceType.EVENT) {
            Event event = events.findByIdAndCollegeId(resourceId, collegeId)
                    .orElseThrow(() -> new EntityNotFoundException("Event not found"));
            return new Resource(event.getTitle(), event.getPrimaryClub());
        }
        Task task = tasks.findByIdAndCollege_Id(resourceId, collegeId)
                .orElseThrow(() -> new EntityNotFoundException("Task not found"));
        if (task.getClub() == null) {
            throw new IllegalStateException("Only club projects can be shared with partner clubs");
        }
        return new Resource(task.getTitle(), task.getClub());
    }

    private String label(ClubCollaboration.ResourceType resourceType) {
        return resourceType == ClubCollaboration.ResourceType.EVENT ? "event" : "project";
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private record Resource(String title, Club hostClub) {
    }
}
