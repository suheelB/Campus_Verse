package com.campusverse.collaboration.repository;

import com.campusverse.collaboration.domain.ClubCollaboration;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface ClubCollaborationRepository extends JpaRepository<ClubCollaboration, UUID> {

    Optional<ClubCollaboration> findByResourceTypeAndResourceIdAndPartnerClub_Id(
            ClubCollaboration.ResourceType resourceType, UUID resourceId, UUID partnerClubId);

    List<ClubCollaboration> findByResourceTypeAndResourceIdAndStatusNotOrderByCreatedAtAsc(
            ClubCollaboration.ResourceType resourceType, UUID resourceId, ClubCollaboration.Status status);

    List<ClubCollaboration> findByResourceTypeAndResourceIdAndStatus(
            ClubCollaboration.ResourceType resourceType, UUID resourceId, ClubCollaboration.Status status);

    List<ClubCollaboration> findByResourceTypeAndResourceIdAndStatusIn(
            ClubCollaboration.ResourceType resourceType, UUID resourceId, Collection<ClubCollaboration.Status> statuses);

    List<ClubCollaboration> findByPartnerClub_IdAndStatusOrderByCreatedAtDesc(
            UUID partnerClubId, ClubCollaboration.Status status);

    List<ClubCollaboration> findByPartnerClub_IdAndStatusInOrderByCreatedAtDesc(
            UUID partnerClubId, Collection<ClubCollaboration.Status> statuses);

    List<ClubCollaboration> findByPartnerClub_IdAndResourceTypeAndStatusIn(
            UUID partnerClubId, ClubCollaboration.ResourceType resourceType, Collection<ClubCollaboration.Status> statuses);

    boolean existsByResourceTypeAndResourceIdAndPartnerClub_IdAndStatus(
            ClubCollaboration.ResourceType resourceType, UUID resourceId, UUID partnerClubId,
            ClubCollaboration.Status status);
}
