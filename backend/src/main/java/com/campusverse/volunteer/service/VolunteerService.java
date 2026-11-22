package com.campusverse.volunteer.service;

import com.campusverse.audit.service.AuditService;
import com.campusverse.clubs.domain.Club;
import com.campusverse.collaboration.dto.CollaborationCapabilitiesDto;
import com.campusverse.collaboration.service.CollaborationAccessService;
import com.campusverse.identity.domain.User;
import com.campusverse.notifications.service.NotificationService;
import com.campusverse.volunteer.domain.VolunteerApplication;
import com.campusverse.volunteer.domain.VolunteerOpportunity;
import com.campusverse.volunteer.dto.ApplyRequest;
import com.campusverse.volunteer.dto.CreateOpportunityRequest;
import com.campusverse.volunteer.dto.VolunteerApplicationDto;
import com.campusverse.volunteer.dto.VolunteerOpportunityDto;
import com.campusverse.volunteer.repository.VolunteerApplicationRepository;
import com.campusverse.volunteer.repository.VolunteerOpportunityRepository;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional
public class VolunteerService {

    private final VolunteerOpportunityRepository opportunities;
    private final VolunteerApplicationRepository applications;
    private final CollaborationAccessService access;
    private final NotificationService notifications;
    private final AuditService audit;
    private final ObjectMapper objectMapper;

    @Transactional(readOnly = true)
    public CollaborationCapabilitiesDto capabilities(UUID userId, UUID collegeId) {
        return access.capabilities(userId, collegeId);
    }

    @Transactional(readOnly = true)
    public List<VolunteerOpportunityDto> list(UUID collegeId, UUID clubId, VolunteerOpportunity.Status status,
                                              UUID viewerId) {
        access.activeUser(viewerId, collegeId);
        VolunteerOpportunity.Status effective = status == null ? VolunteerOpportunity.Status.OPEN : status;
        return opportunities.search(collegeId, clubId, effective).stream()
                .map(opportunity -> toOpportunityDto(opportunity, viewerId))
                .toList();
    }

    @Transactional(readOnly = true)
    public VolunteerOpportunityDto get(UUID opportunityId, UUID collegeId, UUID viewerId) {
        access.activeUser(viewerId, collegeId);
        return toOpportunityDto(opportunity(opportunityId, collegeId), viewerId);
    }

    public VolunteerOpportunityDto create(CreateOpportunityRequest request, UUID actorId, UUID collegeId) {
        User actor = access.activeUser(actorId, collegeId);
        Club club = null;
        if (request.clubId() != null) {
            club = access.clubInCollege(request.clubId(), collegeId);
            access.requireClubManager(club, actorId, collegeId);
        } else {
            access.requireCollegeAdmin(actorId, collegeId);
        }
        validateSchedule(request.startsAt(), request.endsAt());

        VolunteerOpportunity opportunity = VolunteerOpportunity.builder()
                .college(access.college(collegeId))
                .club(club)
                .title(request.title().trim())
                .description(trimToNull(request.description()))
                .role(trimToNull(request.role()))
                .status(VolunteerOpportunity.Status.OPEN)
                .requiredSkills(writeSkills(request.requiredSkills()))
                .hoursCommitted(request.hoursCommitted())
                .slots(request.slots())
                .startsAt(request.startsAt())
                .endsAt(request.endsAt())
                .createdBy(actor)
                .build();
        VolunteerOpportunity saved = opportunities.save(opportunity);
        audit.record(collegeId, actorId, "VOLUNTEER_OPPORTUNITY_CREATE", "VOLUNTEER_OPPORTUNITY",
                saved.getId(), Map.of("title", saved.getTitle(),
                        "clubId", club == null ? "college-wide" : club.getId().toString()));
        return toOpportunityDto(saved, actorId);
    }

    public VolunteerOpportunityDto close(UUID opportunityId, UUID actorId, UUID collegeId) {
        VolunteerOpportunity opportunity = opportunity(opportunityId, collegeId);
        access.requireClubManager(opportunity.getClub(), actorId, collegeId);
        if (opportunity.getStatus() == VolunteerOpportunity.Status.CLOSED) {
            throw new IllegalStateException("This opportunity is already closed");
        }
        opportunity.setStatus(VolunteerOpportunity.Status.CLOSED);
        VolunteerOpportunity saved = opportunities.save(opportunity);
        audit.record(collegeId, actorId, "VOLUNTEER_OPPORTUNITY_CLOSE", "VOLUNTEER_OPPORTUNITY",
                saved.getId(), Map.of("title", saved.getTitle()));
        return toOpportunityDto(saved, actorId);
    }

    public VolunteerApplicationDto apply(UUID opportunityId, ApplyRequest request, UUID volunteerId, UUID collegeId) {
        User volunteer = access.activeUser(volunteerId, collegeId);
        VolunteerOpportunity opportunity = opportunity(opportunityId, collegeId);
        if (opportunity.getStatus() != VolunteerOpportunity.Status.OPEN) {
            throw new IllegalStateException("This opportunity is not open for applications");
        }
        if (opportunity.getEndsAt() != null && opportunity.getEndsAt().isBefore(Instant.now())) {
            throw new IllegalStateException("This opportunity has already ended");
        }
        requireFreeSlot(opportunity);

        VolunteerApplication application = applications
                .findByOpportunity_IdAndVolunteer_Id(opportunityId, volunteerId)
                .orElse(null);
        if (application != null && application.getStatus() == VolunteerApplication.Status.PENDING) {
            throw new IllegalStateException("You already have a pending application for this opportunity");
        }
        if (application != null && application.getStatus() == VolunteerApplication.Status.APPROVED) {
            throw new IllegalStateException("You are already an approved volunteer for this opportunity");
        }
        if (application == null) {
            application = VolunteerApplication.builder()
                    .opportunity(opportunity)
                    .volunteer(volunteer)
                    .build();
        } else {
            application.setAppliedAt(Instant.now());
        }
        application.setStatus(VolunteerApplication.Status.PENDING);
        application.setMessage(trimToNull(request == null ? null : request.message()));
        application.setDecisionNote(null);
        application.setDecidedAt(null);
        application.setDecidedBy(null);

        VolunteerApplication saved = applications.save(application);
        audit.record(collegeId, volunteerId, "VOLUNTEER_APPLICATION_SUBMIT", "VOLUNTEER_APPLICATION",
                saved.getId(), Map.of("opportunityId", opportunityId.toString(),
                        "title", opportunity.getTitle()));
        if (opportunity.getCreatedBy() != null
                && !opportunity.getCreatedBy().getId().equals(volunteerId)) {
            notifications.createNotification(opportunity.getCreatedBy(), "VOLUNTEER_APPLICATION",
                    "New volunteer application",
                    volunteer.getDisplayName() + " applied for \"" + opportunity.getTitle() + "\".",
                    "VOLUNTEER_OPPORTUNITY", opportunity.getId(), null);
        }
        return toApplicationDto(saved);
    }

    public VolunteerApplicationDto decide(UUID opportunityId, UUID applicationId, boolean approve,
                                          String note, UUID actorId, UUID collegeId) {
        VolunteerOpportunity opportunity = opportunity(opportunityId, collegeId);
        access.requireClubManager(opportunity.getClub(), actorId, collegeId);
        User actor = access.activeUser(actorId, collegeId);
        VolunteerApplication application = applications.findByIdAndOpportunity_Id(applicationId, opportunityId)
                .orElseThrow(() -> new EntityNotFoundException("Application not found"));
        if (application.getStatus() != VolunteerApplication.Status.PENDING) {
            throw new IllegalStateException("This application has already been decided");
        }
        if (approve) {
            requireFreeSlot(opportunity);
            application.setStatus(VolunteerApplication.Status.APPROVED);
        } else {
            application.setStatus(VolunteerApplication.Status.REJECTED);
        }
        application.setDecisionNote(trimToNull(note));
        application.setDecidedAt(Instant.now());
        application.setDecidedBy(actor);
        VolunteerApplication saved = applications.save(application);

        String verb = approve ? "approved" : "declined";
        notifications.createNotification(application.getVolunteer(), "VOLUNTEER_DECISION",
                "Volunteer application " + verb,
                "Your application for \"" + opportunity.getTitle() + "\" was " + verb + ".",
                "VOLUNTEER_OPPORTUNITY", opportunity.getId(), null);
        audit.record(collegeId, actorId, approve ? "VOLUNTEER_APPLICATION_APPROVE" : "VOLUNTEER_APPLICATION_REJECT",
                "VOLUNTEER_APPLICATION", saved.getId(),
                Map.of("opportunityId", opportunityId.toString(),
                        "volunteerId", application.getVolunteer().getId().toString()));
        return toApplicationDto(saved);
    }

    public VolunteerApplicationDto withdraw(UUID opportunityId, UUID volunteerId, UUID collegeId) {
        access.activeUser(volunteerId, collegeId);
        VolunteerOpportunity opportunity = opportunity(opportunityId, collegeId);
        VolunteerApplication application = applications
                .findByOpportunity_IdAndVolunteer_Id(opportunityId, volunteerId)
                .orElseThrow(() -> new EntityNotFoundException("Application not found"));
        if (application.getStatus() != VolunteerApplication.Status.PENDING
                && application.getStatus() != VolunteerApplication.Status.APPROVED) {
            throw new IllegalStateException("There is no active application to withdraw");
        }
        application.setStatus(VolunteerApplication.Status.WITHDRAWN);
        application.setDecidedAt(Instant.now());
        VolunteerApplication saved = applications.save(application);
        audit.record(collegeId, volunteerId, "VOLUNTEER_APPLICATION_WITHDRAW", "VOLUNTEER_APPLICATION",
                saved.getId(), Map.of("opportunityId", opportunityId.toString()));
        return toApplicationDto(saved);
    }

    @Transactional(readOnly = true)
    public List<VolunteerApplicationDto> myApplications(UUID volunteerId, UUID collegeId) {
        access.activeUser(volunteerId, collegeId);
        return applications.findMine(volunteerId, collegeId).stream()
                .map(this::toApplicationDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<VolunteerApplicationDto> applications(UUID opportunityId, UUID actorId, UUID collegeId) {
        VolunteerOpportunity opportunity = opportunity(opportunityId, collegeId);
        access.requireClubManager(opportunity.getClub(), actorId, collegeId);
        return applications.findByOpportunity_IdOrderByAppliedAtAsc(opportunityId).stream()
                .map(this::toApplicationDto)
                .toList();
    }

    private VolunteerOpportunity opportunity(UUID opportunityId, UUID collegeId) {
        return opportunities.findByIdAndCollege_Id(opportunityId, collegeId)
                .orElseThrow(() -> new EntityNotFoundException("Volunteer opportunity not found"));
    }

    private void requireFreeSlot(VolunteerOpportunity opportunity) {
        if (opportunity.getSlots() == null) {
            return;
        }
        long approved = applications.countByOpportunity_IdAndStatus(
                opportunity.getId(), VolunteerApplication.Status.APPROVED);
        if (approved >= opportunity.getSlots()) {
            throw new IllegalStateException("All volunteer slots for this opportunity are filled");
        }
    }

    private VolunteerOpportunityDto toOpportunityDto(VolunteerOpportunity opportunity, UUID viewerId) {
        String myStatus = null;
        if (viewerId != null) {
            myStatus = applications.findByOpportunity_IdAndVolunteer_Id(opportunity.getId(), viewerId)
                    .map(application -> application.getStatus().name())
                    .orElse(null);
        }
        return new VolunteerOpportunityDto(
                opportunity.getId(),
                opportunity.getCollege().getId(),
                opportunity.getClub() == null ? null : opportunity.getClub().getId(),
                opportunity.getClub() == null ? null : opportunity.getClub().getName(),
                opportunity.getTitle(),
                opportunity.getDescription(),
                opportunity.getRole(),
                opportunity.getStatus(),
                readSkills(opportunity.getRequiredSkills()),
                opportunity.getHoursCommitted(),
                opportunity.getSlots(),
                opportunity.getStartsAt(),
                opportunity.getEndsAt(),
                opportunity.getCreatedBy() == null ? null : opportunity.getCreatedBy().getId(),
                opportunity.getCreatedBy() == null ? null : opportunity.getCreatedBy().getDisplayName(),
                applications.countByOpportunity_Id(opportunity.getId()),
                applications.countByOpportunity_IdAndStatus(
                        opportunity.getId(), VolunteerApplication.Status.APPROVED),
                myStatus,
                opportunity.getCreatedAt());
    }

    private VolunteerApplicationDto toApplicationDto(VolunteerApplication application) {
        return new VolunteerApplicationDto(
                application.getId(),
                application.getOpportunity().getId(),
                application.getOpportunity().getTitle(),
                application.getVolunteer().getId(),
                application.getVolunteer().getDisplayName(),
                application.getVolunteer().getEmail(),
                application.getStatus(),
                application.getMessage(),
                application.getDecisionNote(),
                application.getAppliedAt(),
                application.getDecidedAt(),
                application.getDecidedBy() == null ? null : application.getDecidedBy().getDisplayName());
    }

    private void validateSchedule(Instant startsAt, Instant endsAt) {
        if (startsAt != null && endsAt != null && !endsAt.isAfter(startsAt)) {
            throw new IllegalArgumentException("The end time must be after the start time");
        }
    }

    private List<String> readSkills(String json) {
        if (json == null || json.isBlank()) {
            return List.of();
        }
        try {
            return objectMapper.readValue(json, new TypeReference<List<String>>() {
            });
        } catch (JsonProcessingException ex) {
            return List.of();
        }
    }

    private String writeSkills(List<String> skills) {
        List<String> cleaned = skills == null ? List.of() : skills.stream()
                .filter(skill -> skill != null && !skill.isBlank())
                .map(String::trim)
                .distinct()
                .toList();
        try {
            return objectMapper.writeValueAsString(cleaned);
        } catch (JsonProcessingException ex) {
            return "[]";
        }
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
