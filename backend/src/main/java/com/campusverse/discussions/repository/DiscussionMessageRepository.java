package com.campusverse.discussions.repository;

import com.campusverse.discussions.domain.DiscussionMessage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface DiscussionMessageRepository extends JpaRepository<DiscussionMessage, UUID> {

    List<DiscussionMessage> findByThread_IdOrderByCreatedAtAsc(UUID threadId);

    Optional<DiscussionMessage> findByIdAndThread_Id(UUID id, UUID threadId);

    long countByThread_Id(UUID threadId);
}
