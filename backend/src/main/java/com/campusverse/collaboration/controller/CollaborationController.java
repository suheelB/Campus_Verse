package com.campusverse.collaboration.controller;

import com.campusverse.collaboration.domain.ClubCollaboration;
import com.campusverse.collaboration.dto.ClubCollaborationDto;
import com.campusverse.collaboration.dto.CollaborationPartnerDto;
import com.campusverse.collaboration.dto.InvitableClubDto;
import com.campusverse.collaboration.dto.InviteClubRequest;
import com.campusverse.collaboration.dto.RespondCollaborationRequest;
import com.campusverse.collaboration.service.ClubCollaborationService;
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
@RequestMapping("/collaboration")
@RequiredArgsConstructor
public class CollaborationController {

    private final ClubCollaborationService collaborations;

    @GetMapping("/invitations")
    public List<ClubCollaborationDto> invitations(@AuthenticationPrincipal CustomUserDetails user) {
        return collaborations.invitationsFor(user.getUserId(), user.getCollegeId());
    }

    @PostMapping("/invitations")
    public ResponseEntity<ClubCollaborationDto> invite(
            @Valid @RequestBody InviteClubRequest request,
            @AuthenticationPrincipal CustomUserDetails user) {
        ClubCollaborationDto created = collaborations.invite(request, user.getUserId(), user.getCollegeId());
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PostMapping("/invitations/{id}/respond")
    public ClubCollaborationDto respond(
            @PathVariable UUID id,
            @Valid @RequestBody RespondCollaborationRequest request,
            @AuthenticationPrincipal CustomUserDetails user) {
        return collaborations.respond(id, request.accept(), user.getUserId(), user.getCollegeId());
    }

    @DeleteMapping("/invitations/{id}")
    public ResponseEntity<Void> revoke(
            @PathVariable UUID id,
            @AuthenticationPrincipal CustomUserDetails user) {
        collaborations.revoke(id, user.getUserId(), user.getCollegeId());
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/partners")
    public List<CollaborationPartnerDto> partners(
            @RequestParam ClubCollaboration.ResourceType resourceType,
            @RequestParam UUID resourceId,
            @AuthenticationPrincipal CustomUserDetails user) {
        return collaborations.managedPartners(resourceType, resourceId, user.getUserId(), user.getCollegeId());
    }

    @GetMapping("/invitable-clubs")
    public List<InvitableClubDto> invitableClubs(
            @RequestParam ClubCollaboration.ResourceType resourceType,
            @RequestParam UUID resourceId,
            @AuthenticationPrincipal CustomUserDetails user) {
        return collaborations.invitableClubs(resourceType, resourceId, user.getUserId(), user.getCollegeId());
    }
}
